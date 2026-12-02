/**
 * Stack & Data Store Choice (documented for Vercel deployment):
 *
 * 1. Framework: React + Vite SPA paired with lightweight Express API routes.
 *    - Locally (and in preview): `server.ts` serves both the API and Vite dev server on port 3000.
 *    - On Vercel: `api/index.ts` wraps the exact same Express app as a Vercel Serverless Function,
 *      while Vercel serves the Vite production bundle from `dist/`.
 *
 * 2. Database: Dual-mode Relational SQL (`pg` PostgreSQL in production / `sql.js` SQLite locally).
 *    - Why: Vercel Serverless Functions have an ephemeral filesystem, so local SQLite files do not
 *      persist across deployments on Vercel. Setting `DATABASE_URL` (e.g., Neon Postgres or
 *      Vercel Postgres) runs the exact same parameterized SQL queries on hosted Postgres.
 *    - For effortless local development without installing Postgres, omitting `DATABASE_URL`
 *      automatically runs an in-process SQLite database (`sql.js`) persisted to `data/study.sqlite`.
 */

import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import type { Database as SqlJsDatabase } from 'sql.js';
import initSqlJs from 'sql.js/dist/sql-wasm-inline.js';
import { SEED_QUESTIONS } from './seedQuestions';

export interface DbRow {
  [key: string]: unknown;
}

interface DbAdapter {
  mode: 'postgres' | 'sqlite';
  query<T = DbRow>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<void>;
}

let adapterPromise: Promise<DbAdapter> | null = null;

function convertPlaceholdersToSqlite(sql: string): string {
  // Convert $1, $2, ... PostgreSQL positional parameters to ? for SQLite
  return sql.replace(/\$\d+/g, '?');
}

async function createPostgresAdapter(connectionString: string): Promise<DbAdapter> {
  const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('localhost') || connectionString.includes('127.0.0.1')
      ? false
      : { rejectUnauthorized: false },
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      normalized_name TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL,
      section_type TEXT NOT NULL CHECK (section_type IN ('Quiz', 'Christmas Exam', 'Model Exam', 'Public Exam')),
      question_text TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL CHECK (correct_index >= 0 AND correct_index <= 3),
      explanation TEXT NOT NULL,
      source_year TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_questions_filter
      ON questions (subject, chapter, section_type);

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL,
      section_type TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      percentage INTEGER NOT NULL,
      answers_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_attempts_leaderboard
      ON quiz_attempts (subject, section_type, student_id);

    CREATE TABLE IF NOT EXISTS owner_config (
      config_key TEXT PRIMARY KEY,
      config_value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pyq_papers (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      section_type TEXT NOT NULL CHECK (section_type IN ('Quiz', 'Christmas Exam', 'Model Exam', 'Public Exam')),
      exam_year TEXT,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_base64 TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_pyq_papers_filter
      ON pyq_papers (subject, section_type, created_at);
  `);

  return {
    mode: 'postgres',
    async query<T = DbRow>(sql: string, params: unknown[] = []): Promise<T[]> {
      const result = await pool.query(sql, params);
      return result.rows as T[];
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      await pool.query(sql, params);
    },
  };
}

async function createSqliteAdapter(): Promise<DbAdapter> {
  const SQL = await initSqlJs();
  const isVercel = Boolean(process.env.VERCEL);
  const dataDir = isVercel
    ? path.resolve('/tmp', 'plustwo-data')
    : path.resolve(process.cwd(), 'data');
  const dbPath = path.join(dataDir, 'study.sqlite');

  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  let db: SqlJsDatabase;
  if (fs.existsSync(dbPath)) {
    const fileBuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  const persist = () => {
    const exported = db.export();
    fs.writeFileSync(dbPath, Buffer.from(exported));
  };

  db.run(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS students (
      id TEXT PRIMARY KEY,
      display_name TEXT NOT NULL,
      normalized_name TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL,
      section_type TEXT NOT NULL CHECK (section_type IN ('Quiz', 'Christmas Exam', 'Model Exam', 'Public Exam')),
      question_text TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL CHECK (correct_index >= 0 AND correct_index <= 3),
      explanation TEXT NOT NULL,
      source_year TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_questions_filter
      ON questions (subject, chapter, section_type);

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
      subject TEXT NOT NULL,
      chapter TEXT NOT NULL,
      section_type TEXT NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      percentage INTEGER NOT NULL,
      answers_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_attempts_leaderboard
      ON quiz_attempts (subject, section_type, student_id);

    CREATE TABLE IF NOT EXISTS owner_config (
      config_key TEXT PRIMARY KEY,
      config_value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pyq_papers (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      section_type TEXT NOT NULL CHECK (section_type IN ('Quiz', 'Christmas Exam', 'Model Exam', 'Public Exam')),
      exam_year TEXT,
      file_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      file_base64 TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_pyq_papers_filter
      ON pyq_papers (subject, section_type, created_at);
  `);
  persist();

  return {
    mode: 'sqlite',
    async query<T = DbRow>(sql: string, params: unknown[] = []): Promise<T[]> {
      const stmt = db.prepare(convertPlaceholdersToSqlite(sql));
      if (params.length > 0) {
        stmt.bind(params as (string | number | null | Uint8Array)[]);
      }
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      stmt.free();
      return rows;
    },
    async execute(sql: string, params: unknown[] = []): Promise<void> {
      const stmt = db.prepare(convertPlaceholdersToSqlite(sql));
      if (params.length > 0) {
        stmt.bind(params as (string | number | null | Uint8Array)[]);
      }
      stmt.step();
      stmt.free();
      persist();
    },
  };
}

async function seedIfEmpty(db: DbAdapter): Promise<void> {
  const rows = await db.query<{ cnt: number | string }>('SELECT COUNT(*) AS cnt FROM questions');
  const count = Number(rows[0]?.cnt ?? 0);
  if (count > 0) return;

  const now = new Date().toISOString();
  for (const q of SEED_QUESTIONS) {
    await db.execute(
      `INSERT INTO questions (id, subject, chapter, section_type, question_text, options_json, correct_index, explanation, source_year, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO NOTHING`,
      [
        q.id,
        q.subject,
        q.chapter,
        q.section_type,
        q.question_text,
        JSON.stringify(q.options),
        q.correct_index,
        q.explanation,
        q.source_year ?? null,
        now,
      ]
    );
  }
}

export async function getDb(): Promise<DbAdapter> {
  if (!adapterPromise) {
    adapterPromise = (async () => {
      const pgUrl =
        process.env.DATABASE_URL ||
        process.env.POSTGRES_URL ||
        process.env.POSTGRES_PRISMA_URL;
      const adapter = pgUrl
        ? await createPostgresAdapter(pgUrl)
        : await createSqliteAdapter();
      await seedIfEmpty(adapter);
      return adapter;
    })().catch((err) => {
      adapterPromise = null;
      throw err;
    });
  }
  return adapterPromise;
}
