-- Kerala Plus Two Study Hub — Relational Database Schema
-- Compatible with PostgreSQL (Vercel Postgres / Neon) and SQLite (local dev fallback).
-- Choice justification:
--   Relational SQL cleanly enforces foreign keys between students and quiz_attempts,
--   supports fast indexed filtering by (subject, chapter, section_type),
--   and allows direct SQL aggregation for the friends leaderboard.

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
