import {
  QuestionDraft,
  SECTION_TYPES,
  SectionType,
  SYLLABUS,
  getSubjectSpec,
} from '../data/syllabus';

export interface ParseDefaults {
  subject: string;
  chapter: string;
  section_type: SectionType;
  source_year?: string;
}

export interface ParsedDraftResult {
  drafts: QuestionDraft[];
  warnings: string[];
  rawText: string;
  fileType: 'json' | 'csv' | 'docx' | 'pdf';
}

function normalizeSubject(input: unknown, fallback: string): string {
  if (typeof input !== 'string' || !input.trim()) return fallback;
  const spec = getSubjectSpec(input);
  if (spec) return spec.name;
  const lower = input.trim().toLowerCase();
  const fuzzy = SYLLABUS.find(
    (s) =>
      s.shortName.toLowerCase() === lower ||
      s.id === lower ||
      s.name.toLowerCase().includes(lower)
  );
  return fuzzy ? fuzzy.name : fallback;
}

function normalizeChapter(input: unknown, subjectName: string, fallback: string): string {
  const spec = getSubjectSpec(subjectName);
  if (!spec) return fallback;
  if (typeof input !== 'string' || !input.trim()) {
    return spec.chapters.includes(fallback) ? fallback : spec.chapters[0];
  }
  const clean = input.trim().toLowerCase();
  const exact = spec.chapters.find((c) => c.toLowerCase() === clean);
  if (exact) return exact;
  const partial = spec.chapters.find(
    (c) => c.toLowerCase().includes(clean) || clean.includes(c.toLowerCase())
  );
  if (partial) return partial;
  return spec.chapters.includes(fallback) ? fallback : spec.chapters[0];
}

function normalizeSection(input: unknown, fallback: SectionType): SectionType {
  if (typeof input !== 'string' || !input.trim()) return fallback;
  const clean = input.trim().toLowerCase();
  const exact = SECTION_TYPES.find((s) => s.toLowerCase() === clean);
  if (exact) return exact;
  if (clean.includes('christmas')) return 'Christmas Exam';
  if (clean.includes('model')) return 'Model Exam';
  if (clean.includes('public') || clean.includes('march') || clean.includes('say')) return 'Public Exam';
  if (clean.includes('quiz')) return 'Quiz';
  return fallback;
}

function parseCorrectIndex(val: unknown, options: string[]): number {
  if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val <= 3) {
    return val;
  }
  const str = String(val ?? '').trim();
  if (!str) return 0;
  const upper = str.toUpperCase();
  if (upper === 'A' || upper === '1' || upper === 'OPTION A') return 0;
  if (upper === 'B' || upper === '2' || upper === 'OPTION B') return 1;
  if (upper === 'C' || upper === '3' || upper === 'OPTION C') return 2;
  if (upper === 'D' || upper === '4' || upper === 'OPTION D') return 3;
  if (upper === '0') return 0;
  const letterMatch = upper.match(/^([A-D])[).:\s]/);
  if (letterMatch) {
    return ['A', 'B', 'C', 'D'].indexOf(letterMatch[1]);
  }
  const idx = options.findIndex((o) => o.trim().toLowerCase() === str.toLowerCase());
  return idx >= 0 ? idx : 0;
}

function parseCsvRows(text: string): string[][] {
  const cleanText = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell.length > 0)) rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell.length > 0)) rows.push(currentRow);
  }

  return rows;
}

export function parseStructuredQuestionText(
  rawText: string,
  defaults: ParseDefaults
): { drafts: QuestionDraft[]; warnings: string[] } {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) {
    return {
      drafts: [],
      warnings: ['No readable text was extracted from this file.'],
    };
  }

  // Split into question blocks using common numbered prefixes like "1.", "Q1.", "Q1:", "Question 1:"
  const lines = normalized.split('\n').map((l) => l.trim());
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  const qStartRegex = /^(?:Q(?:uestion)?\s*\d+[\).:\-]\s*|\d{1,3}[\).]\s+)/i;

  for (const line of lines) {
    if (!line) continue;
    if (qStartRegex.test(line)) {
      if (currentBlock.length > 0) blocks.push(currentBlock);
      currentBlock = [line.replace(qStartRegex, '').trim()];
    } else {
      currentBlock.push(line);
    }
  }
  if (currentBlock.length > 0) blocks.push(currentBlock);

  const drafts: QuestionDraft[] = [];
  const warnings: string[] = [];

  const optRegex = /^(?:\(?([A-D])\)?[\).:\-]\s+)(.+)$/i;
  const ansRegex = /^(?:Answer|Ans|Correct(?:\s*Answer)?|Key|ഉത്തരം)\s*[:\-]\s*(.+)$/i;
  const expRegex = /^(?:Explanation|Reason|Hint|വിശദീകരണം)\s*[:\-]\s*(.+)$/i;
  const metaRegex = /^(Subject|Chapter|Section|Year)\s*[:\-]\s*(.+)$/i;

  for (let bIdx = 0; bIdx < blocks.length; bIdx += 1) {
    const blockLines = blocks[bIdx];
    const expandedLines: string[] = [];
    for (const line of blockLines) {
      // Split inline options like "A) foo  B) bar  C) baz  D) qux"
      const inlineSplit = line.replace(/\s+(?=\(?[B-D]\)?[\).]\s+)/gi, '\n');
      expandedLines.push(...inlineSplit.split('\n').map((s) => s.trim()).filter(Boolean));
    }

    let questionParts: string[] = [];
    const optionsMap: Record<string, string> = {};
    let answerVal = '';
    let explanation = '';
    let subject = defaults.subject;
    let chapter = defaults.chapter;
    let sectionType = defaults.section_type;
    let sourceYear = defaults.source_year ?? '';
    let seenOptions = false;

    for (const line of expandedLines) {
      const metaMatch = line.match(metaRegex);
      if (metaMatch) {
        const key = metaMatch[1].toLowerCase();
        const val = metaMatch[2].trim();
        if (key === 'subject') subject = normalizeSubject(val, subject);
        if (key === 'chapter') chapter = normalizeChapter(val, subject, chapter);
        if (key === 'section') sectionType = normalizeSection(val, sectionType);
        if (key === 'year') sourceYear = val;
        continue;
      }

      const ansMatch = line.match(ansRegex);
      if (ansMatch) {
        answerVal = ansMatch[1].trim();
        continue;
      }

      const expMatch = line.match(expRegex);
      if (expMatch) {
        explanation = expMatch[1].trim();
        continue;
      }

      const optMatch = line.match(optRegex);
      if (optMatch) {
        seenOptions = true;
        optionsMap[optMatch[1].toUpperCase()] = optMatch[2].trim();
        continue;
      }

      if (!seenOptions) {
        questionParts.push(line);
      } else if (explanation) {
        explanation = `${explanation} ${line}`.trim();
      }
    }

    const options: [string, string, string, string] = [
      optionsMap.A ?? '',
      optionsMap.B ?? '',
      optionsMap.C ?? '',
      optionsMap.D ?? '',
    ];

    const questionText = questionParts.join(' ').trim();
    const hasAtLeastTwoOptions = options.filter(Boolean).length >= 2;

    if (questionText && hasAtLeastTwoOptions) {
      const filledOptions: [string, string, string, string] = [
        options[0] || 'Option A',
        options[1] || 'Option B',
        options[2] || 'Option C',
        options[3] || 'Option D',
      ];
      const correctIdx = parseCorrectIndex(answerVal, filledOptions);
      if (!options[2] || !options[3]) {
        warnings.push(
          `Question ${drafts.length + 1} had fewer than 4 options detected — please review options before publishing.`
        );
      }
      if (!answerVal) {
        warnings.push(
          `Question ${drafts.length + 1} did not include an "Answer:" line — defaulted to Option A for review.`
        );
      }

      drafts.push({
        subject,
        chapter: normalizeChapter(chapter, subject, defaults.chapter),
        section_type: sectionType,
        question_text: questionText,
        options: filledOptions,
        correct_index: correctIdx,
        explanation:
          explanation || `Correct option: ${filledOptions[correctIdx]}.`,
        source_year: sourceYear,
      });
    }
  }

  if (drafts.length === 0) {
    warnings.push(
      'Could not auto-detect numbered MCQ blocks (1. ... A) ... B) ... Answer: A). Use the Raw Text helper or download the CSV/JSON template.'
    );
  }

  return { drafts, warnings };
}

export async function parseUploadedQuestionFile(
  file: File,
  defaults: ParseDefaults
): Promise<ParsedDraftResult> {
  const nameLower = file.name.toLowerCase();

  if (nameLower.endsWith('.json')) {
    const rawText = await file.text();
    const parsed = JSON.parse(rawText);
    const items: Record<string, unknown>[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.questions)
        ? parsed.questions
        : [];

    const warnings: string[] = [];
    const drafts: QuestionDraft[] = items.map((item, idx) => {
      const subject = normalizeSubject(item.subject, defaults.subject);
      const chapter = normalizeChapter(item.chapter, subject, defaults.chapter);
      const section_type = normalizeSection(
        item.section_type ?? item.section,
        defaults.section_type
      );

      const rawOpts = Array.isArray(item.options)
        ? item.options.map((o) => String(o ?? '').trim())
        : [
            String(item.option_a ?? item.optionA ?? '').trim(),
            String(item.option_b ?? item.optionB ?? '').trim(),
            String(item.option_c ?? item.optionC ?? '').trim(),
            String(item.option_d ?? item.optionD ?? '').trim(),
          ];

      const options: [string, string, string, string] = [
        rawOpts[0] || '',
        rawOpts[1] || '',
        rawOpts[2] || '',
        rawOpts[3] || '',
      ];
      if (options.some((o) => !o)) {
        warnings.push(`JSON item ${idx + 1} has an empty option — review before publishing.`);
      }

      const correct_index = parseCorrectIndex(
        item.correct_index ?? item.correct_option ?? item.answer,
        options
      );

      return {
        subject,
        chapter,
        section_type,
        question_text: String(item.question_text ?? item.question ?? '').trim(),
        options,
        correct_index,
        explanation:
          String(item.explanation ?? '').trim() ||
          `Correct option: ${options[correct_index] || 'A'}.`,
        source_year: String(item.source_year ?? item.year ?? defaults.source_year ?? '').trim(),
      };
    });

    return { drafts, warnings, rawText, fileType: 'json' };
  }

  if (nameLower.endsWith('.csv')) {
    const rawText = await file.text();
    const rows = parseCsvRows(rawText);
    if (rows.length < 2) {
      return {
        drafts: [],
        warnings: ['CSV must contain a header row and at least one question row.'],
        rawText,
        fileType: 'csv',
      };
    }

    const headers = rows[0].map((h) => h.toLowerCase().replace(/\s+/g, '_'));
    const colIndex = (aliases: string[]): number =>
      headers.findIndex((h) => aliases.includes(h));

    const idxSubject = colIndex(['subject']);
    const idxChapter = colIndex(['chapter', 'topic']);
    const idxSection = colIndex(['section_type', 'section', 'exam_section']);
    const idxQuestion = colIndex(['question_text', 'question']);
    const idxOptA = colIndex(['option_a', 'a', 'opt_a']);
    const idxOptB = colIndex(['option_b', 'b', 'opt_b']);
    const idxOptC = colIndex(['option_c', 'c', 'opt_c']);
    const idxOptD = colIndex(['option_d', 'd', 'opt_d']);
    const idxCorrect = colIndex(['correct_option', 'correct_index', 'answer', 'correct']);
    const idxExplanation = colIndex(['explanation', 'reason']);
    const idxYear = colIndex(['source_year', 'year']);

    const warnings: string[] = [];
    const drafts: QuestionDraft[] = [];

    for (let r = 1; r < rows.length; r += 1) {
      const row = rows[r];
      const getVal = (i: number) => (i >= 0 && i < row.length ? row[i].trim() : '');
      const questionText = getVal(idxQuestion);
      if (!questionText) continue;

      const subject = normalizeSubject(getVal(idxSubject), defaults.subject);
      const chapter = normalizeChapter(getVal(idxChapter), subject, defaults.chapter);
      const section_type = normalizeSection(getVal(idxSection), defaults.section_type);
      const options: [string, string, string, string] = [
        getVal(idxOptA),
        getVal(idxOptB),
        getVal(idxOptC),
        getVal(idxOptD),
      ];
      if (options.some((o) => !o)) {
        warnings.push(`CSV row ${r + 1} has empty options — please complete them in review.`);
      }
      const correct_index = parseCorrectIndex(getVal(idxCorrect), options);
      const explanation =
        getVal(idxExplanation) || `Correct option: ${options[correct_index] || 'A'}.`;

      drafts.push({
        subject,
        chapter,
        section_type,
        question_text: questionText,
        options,
        correct_index,
        explanation,
        source_year: getVal(idxYear) || defaults.source_year || '',
      });
    }

    return { drafts, warnings, rawText, fileType: 'csv' };
  }

  if (nameLower.endsWith('.docx')) {
    const mammothMod = await import('mammoth');
    const mammoth = mammothMod.default ?? mammothMod;
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    const rawText = result.value || '';
    const { drafts, warnings } = parseStructuredQuestionText(rawText, defaults);
    return { drafts, warnings, rawText, fileType: 'docx' };
  }

  if (nameLower.endsWith('.pdf')) {
    const [pdfjsLib, workerMod] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]);
    if (typeof workerMod.default === 'string' && workerMod.default) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
    }
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const pageTexts: string[] = [];

    for (let p = 1; p <= pdf.numPages; p += 1) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const lines: string[] = [];
      let currentLine = '';
      for (const item of content.items) {
        if ('str' in item) {
          currentLine += item.str;
          if (item.hasEOL) {
            lines.push(currentLine.trim());
            currentLine = '';
          } else {
            currentLine += ' ';
          }
        }
      }
      if (currentLine.trim()) lines.push(currentLine.trim());
      pageTexts.push(lines.join('\n'));
    }

    const rawText = pageTexts.join('\n\n');
    const { drafts, warnings } = parseStructuredQuestionText(rawText, defaults);
    return { drafts, warnings, rawText, fileType: 'pdf' };
  }

  throw new Error('Unsupported file format. Please upload a .pdf, .docx, .csv, or .json file.');
}

export const CSV_TEMPLATE_CONTENT = [
  'subject,chapter,section_type,question_text,option_a,option_b,option_c,option_d,correct_option,explanation,source_year',
  '"Accountancy","Accounting for Partnership Firms – Basic Concepts","Public Exam","In the absence of a partnership deed, profits are shared:","Equally","In capital ratio","In sacrificing ratio","According to age","A","Under the Indian Partnership Act 1932, profits and losses are shared equally if no deed exists.","HSE March 2024"',
  '"Malayalam (Second Language)","കിരാതവൃത്തം","Quiz","‘കിരാതവൃത്തം’ എന്ന കവിത രചിച്ചതാര്?","കടമ്മനിട്ട രാമകൃഷ്ണൻ","ഒ.എൻ.വി. കുറുപ്പ്","കുമാരനാശാൻ","ചങ്ങമ്പുഴ","A","പ്രകൃതിയും മനുഷ്യനും തമ്മിലുള്ള സംഘർഷം അവതരിപ്പിക്കുന്ന കടമ്മനിട്ട രാമകൃഷ്ണന്റെ കവിത.","Practice Set"',
].join('\n');

export const JSON_TEMPLATE_CONTENT = JSON.stringify(
  {
    questions: [
      {
        subject: 'Economics',
        chapter: 'Money and Banking',
        section_type: 'Model Exam',
        question_text: 'Which institution acts as the lender of last resort in India?',
        options: [
          'Reserve Bank of India',
          'State Bank of India',
          'NABARD',
          'SEBI',
        ],
        correct_index: 0,
        explanation:
          'The Reserve Bank of India (RBI) acts as the lender of last resort to commercial banks during liquidity crises.',
        source_year: 'Model 2025',
      },
    ],
  },
  null,
  2
);
