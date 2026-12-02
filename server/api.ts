import crypto from 'crypto';
import express, { Request, Response, NextFunction } from 'express';
import { getDb } from './db';
import { SECTION_TYPES, SUBJECT_NAMES, SectionType, getSubjectSpec } from '../src/data/syllabus';

// Server-side HMAC signing secret (uses env var if supplied, otherwise an ephemeral CSPRNG secret)
const SIGNING_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StudentTokenPayload {
  kind: 'student';
  studentId: string;
  displayName: string;
  exp: number;
}

interface OwnerTokenPayload {
  kind: 'owner';
  exp: number;
}

type TokenPayload = StudentTokenPayload | OwnerTokenPayload;

function signToken(payload: TokenPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string | undefined): TokenPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expected = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const [salt, hex] = stored.split(':');
  if (!salt || !hex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const storedBuf = Buffer.from(hex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      result[k] = v;
    }
  }
  return result;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';
  const attrs = [
    `ptd_session=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${60 * 60 * 24 * 30}`,
    isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax',
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';
  const attrs = [
    'ptd_session=',
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax',
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function extractBearer(req: Request): string | undefined {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return undefined;
}

function getStudentFromReq(req: Request): StudentTokenPayload | null {
  const bearer = extractBearer(req);
  const bearerPayload = verifyToken(bearer);
  if (bearerPayload?.kind === 'student') return bearerPayload;
  const cookies = parseCookies(req);
  const cookiePayload = verifyToken(cookies.ptd_session);
  if (cookiePayload?.kind === 'student') return cookiePayload;
  return null;
}

function requireOwner(req: Request, res: Response, next: NextFunction): void {
  const bearer = extractBearer(req);
  const payload = verifyToken(bearer);
  if (!payload || payload.kind !== 'owner') {
    res.status(401).json({ error: 'Owner unlock required to modify the question bank.' });
    return;
  }
  next();
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isValidSection(value: string): value is SectionType {
  return (SECTION_TYPES as readonly string[]).includes(value);
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', async (_req, res) => {
    try {
      const db = await getDb();
      res.json({ ok: true, dbMode: db.mode });
    } catch (err) {
      console.error('Health check failed:', err);
      res.status(500).json({ ok: false, error: 'Database unavailable' });
    }
  });

  // --- Student Name-Only Authentication ---

  app.get('/api/auth/session', async (req, res) => {
    const payload = getStudentFromReq(req);
    if (!payload) {
      res.json({ student: null, token: null });
      return;
    }
    try {
      const db = await getDb();
      const rows = await db.query<{ id: string; display_name: string; normalized_name: string; created_at: string }>(
        'SELECT id, display_name, normalized_name, created_at FROM students WHERE id = $1',
        [payload.studentId]
      );
      if (rows.length === 0) {
        clearSessionCookie(req, res);
        res.json({ student: null, token: null });
        return;
      }
      const freshToken = signToken({
        kind: 'student',
        studentId: rows[0].id,
        displayName: rows[0].display_name,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
      });
      res.json({ student: rows[0], token: freshToken });
    } catch (err) {
      console.error('Session lookup error:', err);
      res.status(500).json({ error: 'Could not verify session.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
      const mode = typeof req.body?.mode === 'string' ? req.body.mode : 'default';

      if (rawName.length < 2 || rawName.length > 40) {
        res.status(400).json({ error: 'Please enter a name between 2 and 40 characters.' });
        return;
      }

      const db = await getDb();
      const norm = normalizeName(rawName);
      const existing = await db.query<{ id: string; display_name: string; normalized_name: string; created_at: string }>(
        'SELECT id, display_name, normalized_name, created_at FROM students WHERE normalized_name = $1',
        [norm]
      );

      if (existing.length > 0) {
        if (mode === 'claim') {
          const student = existing[0];
          const token = signToken({
            kind: 'student',
            studentId: student.id,
            displayName: student.display_name,
            exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
          });
          setSessionCookie(req, res, token);
          res.json({ student, token });
          return;
        }

        if (mode === 'suffix') {
          let counter = 2;
          let candidate = `${rawName} #${counter}`;
          while (counter < 100) {
            const check = await db.query<{ id: string }>(
              'SELECT id FROM students WHERE normalized_name = $1',
              [normalizeName(candidate)]
            );
            if (check.length === 0) break;
            counter += 1;
            candidate = `${rawName} #${counter}`;
          }
          const student = {
            id: `stu_${crypto.randomUUID()}`,
            display_name: candidate,
            normalized_name: normalizeName(candidate),
            created_at: new Date().toISOString(),
          };
          await db.execute(
            'INSERT INTO students (id, display_name, normalized_name, created_at) VALUES ($1, $2, $3, $4)',
            [student.id, student.display_name, student.normalized_name, student.created_at]
          );
          const token = signToken({
            kind: 'student',
            studentId: student.id,
            displayName: student.display_name,
            exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
          });
          setSessionCookie(req, res, token);
          res.status(201).json({ student, token });
          return;
        }

        // Default: inform client of duplicate name and offer claim or unique suffix
        let counter = 2;
        let suggestedName = `${rawName} #${counter}`;
        while (counter < 100) {
          const check = await db.query<{ id: string }>(
            'SELECT id FROM students WHERE normalized_name = $1',
            [normalizeName(suggestedName)]
          );
          if (check.length === 0) break;
          counter += 1;
          suggestedName = `${rawName} #${counter}`;
        }

        res.status(409).json({
          duplicate: true,
          existingName: existing[0].display_name,
          suggestedName,
          message: `"${existing[0].display_name}" is already on the leaderboard.`,
        });
        return;
      }

      const student = {
        id: `stu_${crypto.randomUUID()}`,
        display_name: rawName,
        normalized_name: norm,
        created_at: new Date().toISOString(),
      };
      await db.execute(
        'INSERT INTO students (id, display_name, normalized_name, created_at) VALUES ($1, $2, $3, $4)',
        [student.id, student.display_name, student.normalized_name, student.created_at]
      );
      const token = signToken({
        kind: 'student',
        studentId: student.id,
        displayName: student.display_name,
        exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
      });
      setSessionCookie(req, res, token);
      res.status(201).json({ student, token });
    } catch (err) {
      console.error('Login failed:', err);
      res.status(500).json({ error: 'Could not sign in right now.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // --- Owner Passcode Status / First-Run Setup / Unlock ---

  app.get('/api/owner/status', async (req, res) => {
    try {
      const envPass = process.env.OWNER_PASSCODE?.trim();
      const db = await getDb();
      const rows = await db.query<{ config_value: string }>(
        "SELECT config_value FROM owner_config WHERE config_key = 'owner_passcode_hash'"
      );
      const needsSetup = !envPass && rows.length === 0;
      const bearer = extractBearer(req);
      const tokenPayload = verifyToken(bearer);
      const unlocked = tokenPayload?.kind === 'owner';
      res.json({ needsSetup, unlocked, envConfigured: Boolean(envPass) });
    } catch (err) {
      console.error('Owner status failed:', err);
      res.status(500).json({ error: 'Could not check owner status.' });
    }
  });

  app.post('/api/owner/setup', async (req, res) => {
    try {
      const envPass = process.env.OWNER_PASSCODE?.trim();
      if (envPass) {
        res.status(403).json({ error: 'Owner passcode is configured via environment secret.' });
        return;
      }
      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
      if (passcode.length < 4 || passcode.length > 64) {
        res.status(400).json({ error: 'Passcode must be between 4 and 64 characters.' });
        return;
      }
      const db = await getDb();
      const existing = await db.query<{ config_value: string }>(
        "SELECT config_value FROM owner_config WHERE config_key = 'owner_passcode_hash'"
      );
      if (existing.length > 0) {
        res.status(409).json({ error: 'Owner passcode has already been claimed.' });
        return;
      }
      const hashed = hashPasscode(passcode);
      await db.execute(
        "INSERT INTO owner_config (config_key, config_value, updated_at) VALUES ('owner_passcode_hash', $1, $2)",
        [hashed, new Date().toISOString()]
      );
      const ownerToken = signToken({
        kind: 'owner',
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.status(201).json({ ownerToken });
    } catch (err) {
      console.error('Owner setup failed:', err);
      res.status(500).json({ error: 'Could not save owner passcode.' });
    }
  });

  app.post('/api/owner/unlock', async (req, res) => {
    try {
      const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
      if (!passcode) {
        res.status(400).json({ error: 'Please enter the owner passcode.' });
        return;
      }

      const envPass = process.env.OWNER_PASSCODE?.trim();
      let valid = false;

      if (envPass) {
        const a = Buffer.from(passcode);
        const b = Buffer.from(envPass);
        valid = a.length === b.length && crypto.timingSafeEqual(a, b);
      } else {
        const db = await getDb();
        const rows = await db.query<{ config_value: string }>(
          "SELECT config_value FROM owner_config WHERE config_key = 'owner_passcode_hash'"
        );
        if (rows.length === 0) {
          res.status(409).json({ error: 'Owner passcode has not been set up yet.', needsSetup: true });
          return;
        }
        valid = verifyPasscodeHash(passcode, rows[0].config_value);
      }

      if (!valid) {
        res.status(403).json({ error: 'Incorrect owner passcode.' });
        return;
      }

      const ownerToken = signToken({
        kind: 'owner',
        exp: Date.now() + 1000 * 60 * 60 * 12,
      });
      res.json({ ownerToken });
    } catch (err) {
      console.error('Owner unlock failed:', err);
      res.status(500).json({ error: 'Could not verify owner passcode.' });
    }
  });

  // --- Questions Bank & Stats ---

  app.get('/api/questions', async (req, res) => {
    try {
      const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : '';
      const chapter = typeof req.query.chapter === 'string' ? req.query.chapter.trim() : '';
      const sectionType = typeof req.query.section_type === 'string' ? req.query.section_type.trim() : '';

      const clauses: string[] = [];
      const params: unknown[] = [];

      if (subject && subject !== 'All') {
        params.push(subject);
        clauses.push(`subject = $${params.length}`);
      }
      if (chapter && chapter !== 'All') {
        params.push(chapter);
        clauses.push(`chapter = $${params.length}`);
      }
      if (sectionType && sectionType !== 'All') {
        params.push(sectionType);
        clauses.push(`section_type = $${params.length}`);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const db = await getDb();
      const rows = await db.query<{
        id: string;
        subject: string;
        chapter: string;
        section_type: SectionType;
        question_text: string;
        options_json: string;
        correct_index: number;
        explanation: string;
        source_year: string | null;
        created_at: string;
      }>(
        `SELECT id, subject, chapter, section_type, question_text, options_json, correct_index, explanation, source_year, created_at
         FROM questions ${whereSql} ORDER BY created_at DESC`,
        params
      );

      const formatted = rows.map((row) => ({
        id: row.id,
        subject: row.subject,
        chapter: row.chapter,
        section_type: row.section_type,
        question_text: row.question_text,
        options: JSON.parse(row.options_json) as string[],
        correct_index: Number(row.correct_index),
        explanation: row.explanation,
        source_year: row.source_year,
        created_at: row.created_at,
      }));

      res.json({ questions: formatted });
    } catch (err) {
      console.error('Fetch questions failed:', err);
      res.status(500).json({ error: 'Could not load questions.' });
    }
  });

  app.get('/api/questions/stats', async (_req, res) => {
    try {
      const db = await getDb();
      const rows = await db.query<{
        subject: string;
        section_type: SectionType;
        cnt: number | string;
      }>('SELECT subject, section_type, COUNT(*) AS cnt FROM questions GROUP BY subject, section_type');

      const stats = rows.map((r) => ({
        subject: r.subject,
        section_type: r.section_type,
        count: Number(r.cnt),
      }));
      res.json({ stats });
    } catch (err) {
      console.error('Stats fetch failed:', err);
      res.status(500).json({ error: 'Could not load question statistics.' });
    }
  });

  app.post('/api/questions/bulk', requireOwner, async (req, res) => {
    try {
      const items = Array.isArray(req.body?.questions) ? req.body.questions : null;
      if (!items || items.length === 0) {
        res.status(400).json({ error: 'Provide at least one question to publish.' });
        return;
      }
      if (items.length > 500) {
        res.status(400).json({ error: 'Please publish at most 500 questions per batch.' });
        return;
      }

      const validated: {
        id: string;
        subject: string;
        chapter: string;
        section_type: SectionType;
        question_text: string;
        options: string[];
        correct_index: number;
        explanation: string;
        source_year: string | null;
      }[] = [];

      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        const subjectRaw = typeof item?.subject === 'string' ? item.subject.trim() : '';
        const matchedSubject = getSubjectSpec(subjectRaw);
        if (!matchedSubject) {
          res.status(400).json({ error: `Row ${i + 1}: Unknown subject "${subjectRaw}".` });
          return;
        }

        const chapterRaw = typeof item?.chapter === 'string' ? item.chapter.trim() : '';
        const matchedChapter = matchedSubject.chapters.find(
          (c) => c.toLowerCase() === chapterRaw.toLowerCase()
        );
        if (!matchedChapter) {
          res.status(400).json({
            error: `Row ${i + 1}: Chapter "${chapterRaw}" does not match ${matchedSubject.name} syllabus.`,
          });
          return;
        }

        const sectionRaw = typeof item?.section_type === 'string' ? item.section_type.trim() : '';
        if (!isValidSection(sectionRaw)) {
          res.status(400).json({
            error: `Row ${i + 1}: Section "${sectionRaw}" must be Quiz, Christmas Exam, Model Exam, or Public Exam.`,
          });
          return;
        }

        const questionText = typeof item?.question_text === 'string' ? item.question_text.trim() : '';
        if (questionText.length < 3 || questionText.length > 2000) {
          res.status(400).json({ error: `Row ${i + 1}: Question text is required (3–2000 chars).` });
          return;
        }

        const options = Array.isArray(item?.options)
          ? item.options.map((o: unknown) => (typeof o === 'string' ? o.trim() : '')).filter(Boolean)
          : [];
        if (options.length !== 4) {
          res.status(400).json({ error: `Row ${i + 1}: Exactly 4 non-empty options are required.` });
          return;
        }

        const correctIndex = Number(item?.correct_index);
        if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
          res.status(400).json({ error: `Row ${i + 1}: Correct answer index must be 0–3.` });
          return;
        }

        const explanation =
          typeof item?.explanation === 'string' && item.explanation.trim().length > 0
            ? item.explanation.trim().slice(0, 2000)
            : `Correct option: ${options[correctIndex]}.`;

        const sourceYear =
          typeof item?.source_year === 'string' && item.source_year.trim().length > 0
            ? item.source_year.trim().slice(0, 40)
            : null;

        validated.push({
          id: `q_${crypto.randomUUID()}`,
          subject: matchedSubject.name,
          chapter: matchedChapter,
          section_type: sectionRaw,
          question_text: questionText,
          options,
          correct_index: correctIndex,
          explanation,
          source_year: sourceYear,
        });
      }

      const db = await getDb();
      const now = new Date().toISOString();
      for (const q of validated) {
        await db.execute(
          `INSERT INTO questions (id, subject, chapter, section_type, question_text, options_json, correct_index, explanation, source_year, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [
            q.id,
            q.subject,
            q.chapter,
            q.section_type,
            q.question_text,
            JSON.stringify(q.options),
            q.correct_index,
            q.explanation,
            q.source_year,
            now,
          ]
        );
      }

      res.status(201).json({ inserted: validated.length });
    } catch (err) {
      console.error('Bulk question publish failed:', err);
      res.status(500).json({ error: 'Could not publish questions.' });
    }
  });

  app.delete('/api/questions/:id', requireOwner, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'Missing question ID.' });
        return;
      }
      const db = await getDb();
      await db.execute('DELETE FROM questions WHERE id = $1', [id]);
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete question failed:', err);
      res.status(500).json({ error: 'Could not delete question.' });
    }
  });

  // --- Quiz Attempts & Scoring ---

  app.post('/api/quiz/submit', async (req, res) => {
    try {
      const student = getStudentFromReq(req);
      if (!student) {
        res.status(401).json({ error: 'Please sign in with your name before submitting a quiz.' });
        return;
      }

      const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim() : 'All';
      const chapter = typeof req.body?.chapter === 'string' ? req.body.chapter.trim() : 'All';
      const sectionType = typeof req.body?.section_type === 'string' ? req.body.section_type.trim() : 'Quiz';
      const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];

      if (answers.length === 0 || answers.length > 200) {
        res.status(400).json({ error: 'Quiz submission must include at least one answered question.' });
        return;
      }

      const db = await getDb();
      const questionIds: string[] = [];
      const selectedMap = new Map<string, number>();

      for (const ans of answers) {
        const qId = typeof ans?.question_id === 'string' ? ans.question_id.trim() : '';
        const sel = Number(ans?.selected_index);
        if (!qId || !Number.isInteger(sel) || sel < -1 || sel > 3) {
          res.status(400).json({ error: 'Invalid answer payload.' });
          return;
        }
        if (!selectedMap.has(qId)) {
          questionIds.push(qId);
          selectedMap.set(qId, sel);
        }
      }

      const placeholders = questionIds.map((_, idx) => `$${idx + 1}`).join(', ');
      const rows = await db.query<{
        id: string;
        correct_index: number;
        explanation: string;
      }>(`SELECT id, correct_index, explanation FROM questions WHERE id IN (${placeholders})`, questionIds);

      if (rows.length === 0) {
        res.status(400).json({ error: 'No matching questions found in the bank.' });
        return;
      }

      const rowById = new Map(rows.map((r) => [r.id, r]));
      let score = 0;
      const reviews = questionIds
        .map((qId) => {
          const record = rowById.get(qId);
          if (!record) return null;
          const selectedIndex = selectedMap.get(qId) ?? -1;
          const correctIndex = Number(record.correct_index);
          const isCorrect = selectedIndex === correctIndex;
          if (isCorrect) score += 1;
          return {
            question_id: qId,
            selected_index: selectedIndex,
            correct_index: correctIndex,
            is_correct: isCorrect,
            explanation: record.explanation,
          };
        })
        .filter((r): r is NonNullable<typeof r> => r !== null);

      const total = reviews.length;
      const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
      const attemptId = `att_${crypto.randomUUID()}`;
      const now = new Date().toISOString();

      await db.execute(
        `INSERT INTO quiz_attempts (id, student_id, subject, chapter, section_type, score, total, percentage, answers_json, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          attemptId,
          student.studentId,
          SUBJECT_NAMES.includes(subject) ? subject : 'All',
          chapter || 'All',
          isValidSection(sectionType) ? sectionType : 'Quiz',
          score,
          total,
          percentage,
          JSON.stringify(reviews),
          now,
        ]
      );

      res.status(201).json({
        attempt_id: attemptId,
        score,
        total,
        percentage,
        reviews,
      });
    } catch (err) {
      console.error('Quiz submission failed:', err);
      res.status(500).json({ error: 'Could not grade quiz submission.' });
    }
  });

  // --- Friends Leaderboard ---

  app.get('/api/leaderboard', async (req, res) => {
    try {
      const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : 'All';
      const sectionType = typeof req.query.section_type === 'string' ? req.query.section_type.trim() : 'All';

      const clauses: string[] = [];
      const params: unknown[] = [];

      if (subject && subject !== 'All') {
        params.push(subject);
        clauses.push(`qa.subject = $${params.length}`);
      }
      if (sectionType && sectionType !== 'All') {
        params.push(sectionType);
        clauses.push(`qa.section_type = $${params.length}`);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const db = await getDb();

      const rows = await db.query<{
        student_id: string;
        display_name: string;
        attempts_count: number | string;
        total_correct: number | string;
        total_questions: number | string;
        best_percentage: number | string;
        avg_percentage: number | string;
        last_attempt_at: string;
      }>(
        `SELECT
           s.id AS student_id,
           s.display_name AS display_name,
           COUNT(qa.id) AS attempts_count,
           SUM(qa.score) AS total_correct,
           SUM(qa.total) AS total_questions,
           MAX(qa.percentage) AS best_percentage,
           ROUND(AVG(qa.percentage)) AS avg_percentage,
           MAX(qa.created_at) AS last_attempt_at
         FROM quiz_attempts qa
         INNER JOIN students s ON s.id = qa.student_id
         ${whereSql}
         GROUP BY s.id, s.display_name
         ORDER BY avg_percentage DESC, total_correct DESC, attempts_count DESC, last_attempt_at DESC
         LIMIT 50`,
        params
      );

      const leaderboard = rows.map((r) => ({
        student_id: r.student_id,
        display_name: r.display_name,
        attempts_count: Number(r.attempts_count),
        total_correct: Number(r.total_correct),
        total_questions: Number(r.total_questions),
        best_percentage: Number(r.best_percentage),
        avg_percentage: Number(r.avg_percentage),
        last_attempt_at: r.last_attempt_at,
      }));

      res.json({ leaderboard });
    } catch (err) {
      console.error('Leaderboard fetch failed:', err);
      res.status(500).json({ error: 'Could not load leaderboard.' });
    }
  });

  // --- Downloadable & Viewable PYQ Papers ---

  const ALLOWED_PYQ_MIMES = new Set([
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/csv',
    'application/json',
    'text/plain',
    'image/png',
    'image/jpeg',
  ]);

  const INLINE_SAFE_MIMES = new Set([
    'application/pdf',
    'image/png',
    'image/jpeg',
    'text/plain',
  ]);

  app.get('/api/pyq-papers', async (req, res) => {
    try {
      const subject = typeof req.query.subject === 'string' ? req.query.subject.trim() : 'All';
      const sectionType = typeof req.query.section_type === 'string' ? req.query.section_type.trim() : 'All';

      const clauses: string[] = [];
      const params: unknown[] = [];

      if (subject && subject !== 'All') {
        params.push(subject);
        clauses.push(`subject = $${params.length}`);
      }
      if (sectionType && sectionType !== 'All') {
        params.push(sectionType);
        clauses.push(`section_type = $${params.length}`);
      }

      const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const db = await getDb();
      const rows = await db.query<{
        id: string;
        title: string;
        subject: string;
        section_type: SectionType;
        exam_year: string | null;
        file_name: string;
        mime_type: string;
        file_size: number | string;
        created_at: string;
      }>(
        `SELECT id, title, subject, section_type, exam_year, file_name, mime_type, file_size, created_at
         FROM pyq_papers ${whereSql} ORDER BY created_at DESC`,
        params
      );

      res.json({
        papers: rows.map((r) => ({
          id: r.id,
          title: r.title,
          subject: r.subject,
          section_type: r.section_type,
          exam_year: r.exam_year,
          file_name: r.file_name,
          mime_type: r.mime_type,
          file_size: Number(r.file_size),
          created_at: r.created_at,
        })),
      });
    } catch (err) {
      console.error('List PYQ papers failed:', err);
      res.status(500).json({ error: 'Could not load PYQ papers.' });
    }
  });

  app.get('/api/pyq-papers/:id/file', async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      const inlineRequested = req.query.view === '1';
      if (!id) {
        res.status(400).json({ error: 'Missing paper ID.' });
        return;
      }

      const db = await getDb();
      const rows = await db.query<{
        file_name: string;
        mime_type: string;
        file_base64: string;
      }>('SELECT file_name, mime_type, file_base64 FROM pyq_papers WHERE id = $1', [id]);

      if (rows.length === 0) {
        res.status(404).json({ error: 'PYQ paper not found.' });
        return;
      }

      const paper = rows[0];
      const buffer = Buffer.from(paper.file_base64, 'base64');
      const safeDisposition =
        inlineRequested && INLINE_SAFE_MIMES.has(paper.mime_type)
          ? 'inline'
          : 'attachment';
      const asciiFileName = paper.file_name.replace(/[^\x20-\x7E]+/g, '_').replace(/["\\]/g, '_');

      res.setHeader('Content-Type', paper.mime_type);
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader(
        'Content-Disposition',
        `${safeDisposition}; filename="${asciiFileName || 'pyq-paper'}"`
      );
      res.send(buffer);
    } catch (err) {
      console.error('Serve PYQ file failed:', err);
      res.status(500).json({ error: 'Could not download PYQ paper.' });
    }
  });

  app.post('/api/pyq-papers', requireOwner, async (req, res) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
      const subjectRaw = typeof req.body?.subject === 'string' ? req.body.subject.trim() : '';
      const sectionRaw = typeof req.body?.section_type === 'string' ? req.body.section_type.trim() : '';
      const examYear =
        typeof req.body?.exam_year === 'string' && req.body.exam_year.trim().length > 0
          ? req.body.exam_year.trim().slice(0, 40)
          : null;
      const rawFileName = typeof req.body?.file_name === 'string' ? req.body.file_name.trim() : '';
      const mimeType = typeof req.body?.mime_type === 'string' ? req.body.mime_type.trim() : '';
      const fileBase64 = typeof req.body?.file_base64 === 'string' ? req.body.file_base64.trim() : '';

      if (title.length < 2 || title.length > 140) {
        res.status(400).json({ error: 'Paper title must be between 2 and 140 characters.' });
        return;
      }

      const matchedSubject = getSubjectSpec(subjectRaw);
      if (!matchedSubject) {
        res.status(400).json({ error: 'Please select a valid subject.' });
        return;
      }
      if (!isValidSection(sectionRaw)) {
        res.status(400).json({ error: 'Please select a valid exam section.' });
        return;
      }
      if (!ALLOWED_PYQ_MIMES.has(mimeType)) {
        res.status(400).json({
          error: 'Allowed file formats: PDF, DOCX, PNG, JPG, CSV, JSON, or TXT.',
        });
        return;
      }
      if (!fileBase64) {
        res.status(400).json({ error: 'Uploaded file payload is empty.' });
        return;
      }

      const buffer = Buffer.from(fileBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 3_000_000) {
        res.status(400).json({ error: 'File size must be under 3 MB.' });
        return;
      }

      const cleanFileName = rawFileName
        .split(/[\\/]/)
        .pop()!
        .replace(/[^a-zA-Z0-9._\-\u0D00-\u0D7F ]+/g, '_')
        .slice(0, 120) || 'paper.pdf';

      const id = `pyq_${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      const db = await getDb();

      await db.execute(
        `INSERT INTO pyq_papers (id, title, subject, section_type, exam_year, file_name, mime_type, file_size, file_base64, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          id,
          title,
          matchedSubject.name,
          sectionRaw,
          examYear,
          cleanFileName,
          mimeType,
          buffer.length,
          fileBase64,
          now,
        ]
      );

      res.status(201).json({
        paper: {
          id,
          title,
          subject: matchedSubject.name,
          section_type: sectionRaw,
          exam_year: examYear,
          file_name: cleanFileName,
          mime_type: mimeType,
          file_size: buffer.length,
          created_at: now,
        },
      });
    } catch (err) {
      console.error('Upload PYQ paper failed:', err);
      res.status(500).json({ error: 'Could not save PYQ paper.' });
    }
  });

  app.delete('/api/pyq-papers/:id', requireOwner, async (req, res) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        res.status(400).json({ error: 'Missing paper ID.' });
        return;
      }
      const db = await getDb();
      await db.execute('DELETE FROM pyq_papers WHERE id = $1', [id]);
      res.json({ ok: true });
    } catch (err) {
      console.error('Delete PYQ paper failed:', err);
      res.status(500).json({ error: 'Could not delete PYQ paper.' });
    }
  });

  return app;
}
