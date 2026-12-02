import {
  LeaderboardEntry,
  PyqPaperRecord,
  QuestionDraft,
  QuestionRecord,
  QuizSubmissionResult,
  SectionType,
  StudentRecord,
} from '../data/syllabus';

export interface QuestionStat {
  subject: string;
  section_type: SectionType;
  count: number;
}

export interface DuplicateNameError {
  duplicate: true;
  existingName: string;
  suggestedName: string;
  message: string;
}

export function hasMalayalamChars(text: string): boolean {
  return /[\u0D00-\u0D7F]/.test(text);
}

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(
      typeof data?.error === 'string'
        ? data.error
        : typeof data?.message === 'string'
          ? data.message
          : `Request failed (${res.status})`
    ) as Error & { status?: number; payload?: unknown };
    err.status = res.status;
    err.payload = data ?? {};
    throw err;
  }
  if (!data || (!contentType.includes('application/json') && typeof data !== 'object')) {
    throw new Error('Unexpected response from server.');
  }
  return data as T;
}

export async function fetchSession(
  studentToken?: string | null
): Promise<{ student: StudentRecord | null; token: string | null }> {
  const headers: Record<string, string> = {};
  if (studentToken) headers.Authorization = `Bearer ${studentToken}`;
  const res = await fetch('/api/auth/session', {
    credentials: 'include',
    headers,
  });
  return parseJsonResponse(res);
}

export async function loginWithName(
  name: string,
  mode: 'default' | 'claim' | 'suffix' = 'default'
): Promise<{ student: StudentRecord; token: string }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, mode }),
  });
  return parseJsonResponse(res);
}

export async function logoutStudent(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  });
}

export async function fetchQuestions(filters: {
  subject?: string;
  chapter?: string;
  section_type?: string;
}): Promise<QuestionRecord[]> {
  const params = new URLSearchParams();
  if (filters.subject && filters.subject !== 'All') params.set('subject', filters.subject);
  if (filters.chapter && filters.chapter !== 'All') params.set('chapter', filters.chapter);
  if (filters.section_type && filters.section_type !== 'All') {
    params.set('section_type', filters.section_type);
  }
  const qs = params.toString();
  const res = await fetch(`/api/questions${qs ? `?${qs}` : ''}`);
  const data = await parseJsonResponse<{ questions?: QuestionRecord[] }>(res);
  return Array.isArray(data.questions) ? data.questions : [];
}

export async function fetchQuestionStats(): Promise<QuestionStat[]> {
  const res = await fetch('/api/questions/stats');
  const data = await parseJsonResponse<{ stats?: QuestionStat[] }>(res);
  return Array.isArray(data.stats) ? data.stats : [];
}

export async function submitQuizAttempt(
  payload: {
    subject: string;
    chapter: string;
    section_type: SectionType;
    answers: { question_id: string; selected_index: number }[];
  },
  studentToken?: string | null
): Promise<QuizSubmissionResult> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (studentToken) headers.Authorization = `Bearer ${studentToken}`;
  const res = await fetch('/api/quiz/submit', {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(payload),
  });
  return parseJsonResponse(res);
}

export async function fetchLeaderboard(filters: {
  subject?: string;
  section_type?: string;
}): Promise<LeaderboardEntry[]> {
  const params = new URLSearchParams();
  if (filters.subject && filters.subject !== 'All') params.set('subject', filters.subject);
  if (filters.section_type && filters.section_type !== 'All') {
    params.set('section_type', filters.section_type);
  }
  const qs = params.toString();
  const res = await fetch(`/api/leaderboard${qs ? `?${qs}` : ''}`);
  const data = await parseJsonResponse<{ leaderboard?: LeaderboardEntry[] }>(res);
  return Array.isArray(data.leaderboard) ? data.leaderboard : [];
}

export async function fetchOwnerStatus(ownerToken?: string | null): Promise<{
  needsSetup: boolean;
  unlocked: boolean;
  envConfigured: boolean;
}> {
  const headers: Record<string, string> = {};
  if (ownerToken) headers.Authorization = `Bearer ${ownerToken}`;
  const res = await fetch('/api/owner/status', { headers });
  return parseJsonResponse(res);
}

export async function setupOwnerPasscode(passcode: string): Promise<{ ownerToken: string }> {
  const res = await fetch('/api/owner/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJsonResponse(res);
}

export async function unlockOwnerAccess(passcode: string): Promise<{ ownerToken: string }> {
  const res = await fetch('/api/owner/unlock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  return parseJsonResponse(res);
}

export async function publishQuestionsBulk(
  questions: QuestionDraft[],
  ownerToken: string
): Promise<{ inserted: number }> {
  const res = await fetch('/api/questions/bulk', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ownerToken}`,
    },
    body: JSON.stringify({ questions }),
  });
  return parseJsonResponse(res);
}

export async function deleteQuestionById(id: string, ownerToken: string): Promise<void> {
  const res = await fetch(`/api/questions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${ownerToken}`,
    },
  });
  await parseJsonResponse(res);
}

export async function fetchPyqPapers(filters: {
  subject?: string;
  section_type?: string;
}): Promise<PyqPaperRecord[]> {
  const params = new URLSearchParams();
  if (filters.subject && filters.subject !== 'All') params.set('subject', filters.subject);
  if (filters.section_type && filters.section_type !== 'All') {
    params.set('section_type', filters.section_type);
  }
  const qs = params.toString();
  const res = await fetch(`/api/pyq-papers${qs ? `?${qs}` : ''}`);
  const data = await parseJsonResponse<{ papers?: PyqPaperRecord[] }>(res);
  return Array.isArray(data.papers) ? data.papers : [];
}

export async function uploadPyqPaper(
  payload: {
    title: string;
    subject: string;
    section_type: SectionType;
    exam_year?: string;
    file_name: string;
    mime_type: string;
    file_base64: string;
  },
  ownerToken: string
): Promise<PyqPaperRecord> {
  const res = await fetch('/api/pyq-papers', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${ownerToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ paper: PyqPaperRecord }>(res);
  return data.paper;
}

export async function deletePyqPaper(id: string, ownerToken: string): Promise<void> {
  const res = await fetch(`/api/pyq-papers/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${ownerToken}`,
    },
  });
  await parseJsonResponse(res);
}

export function getPyqPaperViewUrl(id: string): string {
  return `/api/pyq-papers/${encodeURIComponent(id)}/file?view=1`;
}

export function getPyqPaperDownloadUrl(id: string): string {
  return `/api/pyq-papers/${encodeURIComponent(id)}/file`;
}
