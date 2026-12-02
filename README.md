# Plus Two Desk — Kerala HSE Study Hub

A personal, mobile- and desktop-ready study platform for Kerala Plus Two (Class 12) Commerce & Languages students. Built with React, Vite, Tailwind CSS, Express/Vercel Serverless API routes, and a dual-mode relational SQL layer (PostgreSQL on Vercel / zero-config local SQLite in development).

## Stack & Data Store Justification

- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS v4, loading `Noto Sans Malayalam`, `Bricolage Grotesque`, `Plus Jakarta Sans`, and `IBM Plex Mono` for clean bilingual and tabular rendering.
- **API:** Shared Express application (`server/api.ts`) served by `server.ts` during local development and pre-bundled by `npm run build` into `api/index.js` as a standalone CommonJS Vercel Serverless Function.
- **Database:** Dual-mode SQL (`server/db.ts`) using `pg` (PostgreSQL) when `DATABASE_URL` is configured (Vercel Postgres / Neon / Supabase) and falling back to `sql.js` (inline WASM SQLite persisted to `data/study.sqlite` locally or `/tmp` on Vercel cold starts). Setting `DATABASE_URL` is recommended on Vercel so uploaded PYQs, questions, and leaderboard scores persist permanently across deployments.

## Project File Structure

```text
├── api/
│   ├── index.js                  # Pre-bundled CommonJS Vercel Serverless Function
│   └── package.json              # Marks /api as CommonJS for Node/Vercel
├── scripts/
│   └── build-api.mjs             # Bundles server/api.ts into api/index.js during build
├── server/
│   ├── api.ts                    # Shared Express API routes (auth, questions, quiz, leaderboard, PYQs)
│   ├── db.ts                     # Dual-mode PostgreSQL / SQLite database adapter
│   └── seedQuestions.ts          # Starter Kerala Plus Two questions across all 7 subjects
├── src/
│   ├── api/client.ts             # Typed frontend API client
│   ├── components/
│   │   ├── DashboardView.tsx     # Quick-launch dashboard with exam & subject shortcuts
│   │   ├── ExamArchiveView.tsx   # Revision view for Christmas, Model, Public Exam & Quiz
│   │   ├── LeaderboardView.tsx   # Friends leaderboard filterable by subject & section
│   │   ├── NameLoginModal.tsx    # Name-only sign-in with duplicate name resolution
│   │   ├── OwnerUploadView.tsx   # Passcode-protected MCQ & PYQ paper uploader
│   │   ├── PyqLibraryView.tsx    # Filterable PYQ viewer, downloader & offline sheet export
│   │   └── QuizRunner.tsx        # Interactive quiz runner with instant explanations
│   ├── data/syllabus.ts          # Exact Kerala Plus Two subjects, chapters & types
│   ├── db/schema.sql             # Relational SQL schema (PostgreSQL & SQLite compatible)
│   ├── utils/questionFileParser.ts # PDF, DOCX, CSV & JSON client-side file parser
│   ├── App.tsx                   # Main responsive layout & navigation
│   └── index.css                 # Tailwind v4 & Malayalam Unicode typography styles
├── templates/
│   ├── questions-template.csv    # Ready-to-fill CSV upload template
│   └── questions-template.json   # Ready-to-fill JSON upload template
├── server.ts                     # Local/Node Express + Vite server (port 3000)
├── vercel.json                   # Vercel build & /api rewrite rules
└── .env.example                  # Optional DATABASE_URL & OWNER_PASSCODE variables
```

## Database Schema (`src/db/schema.sql`)

- `students`: `id`, `display_name`, `normalized_name` (unique), `created_at`
- `questions`: `id`, `subject`, `chapter`, `section_type`, `question_text`, `options_json`, `correct_index`, `explanation`, `source_year`, `created_at`
- `quiz_attempts`: `id`, `student_id`, `subject`, `chapter`, `section_type`, `score`, `total`, `percentage`, `answers_json`, `created_at`
- `owner_config`: `config_key`, `config_value` (scrypt-hashed owner passcode), `updated_at`
- `pyq_papers`: `id`, `title`, `subject`, `section_type`, `exam_year`, `file_name`, `mime_type`, `file_size`, `file_base64`, `created_at`

## Question Upload Templates

Downloadable directly inside **Upload Bank** or found in `templates/`:

- **CSV:** `subject,chapter,section_type,question_text,option_a,option_b,option_c,option_d,correct_option,explanation,source_year`
- **JSON:** `{ "questions": [{ "subject", "chapter", "section_type", "question_text", "options": [4 strings], "correct_index": 0..3, "explanation", "source_year" }] }`
- **PDF / DOCX:** Numbered MCQs (`1.`, `A) ... B) ... C) ... D) ...`, `Answer: A`, `Explanation: ...`). Every file opens in an editable **Review Before Publishing** screen.

## Local Setup & Run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. No external database setup is needed locally; `data/study.sqlite` is created and seeded automatically.

## Vercel Deployment Steps

1. Provision a free PostgreSQL database (Neon via Vercel Marketplace, Supabase, or Vercel Postgres).
2. Push this repository to GitHub and import it in **Vercel**.
3. In Vercel **Project Settings → Environment Variables**, add:
   - `DATABASE_URL` = your PostgreSQL connection string
   - `OWNER_PASSCODE` = your chosen passcode for uploading/managing questions
   - `SESSION_SECRET` = any random 32+ character string
4. Keep the default Build Command (`npm run build`) and Output Directory (`dist`) configured in `vercel.json`, then click **Deploy**.
