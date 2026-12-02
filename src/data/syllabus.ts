export const SECTION_TYPES = [
  'Quiz',
  'Christmas Exam',
  'Model Exam',
  'Public Exam',
] as const;

export type SectionType = (typeof SECTION_TYPES)[number];

export interface SubjectSpec {
  id: string;
  name: string;
  shortName: string;
  isMalayalam?: boolean;
  chapters: readonly string[];
}

export const SYLLABUS: readonly SubjectSpec[] = [
  {
    id: 'accountancy',
    name: 'Accountancy',
    shortName: 'Accountancy',
    chapters: [
      'Accounting for Partnership Firms – Basic Concepts',
      'Reconstitution of a Partnership Firm – Admission of a Partner',
      'Reconstitution of a Partnership Firm – Retirement/Death of a Partner',
      'Dissolution of a Partnership Firm',
    ],
  },
  {
    id: 'computerised-accounting',
    name: 'Computerised Accounting',
    shortName: 'Comp. Accounting',
    chapters: [
      'Overview of Computerised Accounting System',
      'Accounting Software',
      'Creating and Maintaining a Company',
      'Creating Accounting Masters',
      'Recording Accounting Transactions',
      'Generating Accounting Reports',
    ],
  },
  {
    id: 'business-studies',
    name: 'Business Studies',
    shortName: 'Business Studies',
    chapters: [
      'Nature and Significance of Management',
      'Principles of Management',
      'Business Environment',
      'Planning',
      'Organising',
      'Staffing',
      'Directing',
      'Controlling',
      'Financial Management',
      'Financial Markets',
      'Marketing Management',
      'Consumer Protection',
    ],
  },
  {
    id: 'economics',
    name: 'Economics',
    shortName: 'Economics',
    chapters: [
      'Introduction',
      'National Income Accounting',
      'Money and Banking',
      'Determination of Income and Employment',
      'Government Budget and the Economy',
      'Open Economy',
    ],
  },
  {
    id: 'computer-application',
    name: 'Computer Application (Commerce)',
    shortName: 'Comp. Application',
    chapters: [
      'Review of C++ Programming',
      'Arrays',
      'Functions',
      'Web Technology',
      'Web Designing Using HTML',
      'Client Side Scripting Using JavaScript',
      'Web Hosting',
      'Database Management System (DBMS)',
      'Structured Query Language (SQL)',
      'Enterprise Resource Planning (ERP)',
      'Trends and Issues in ICT',
    ],
  },
  {
    id: 'english',
    name: 'English',
    shortName: 'English',
    chapters: [
      'The 3Ls of Empowerment',
      'Any Woman',
      'Matchbox',
      'Horegallu',
      'Mending Wall',
      'Amigo Brothers',
      'The Hour of Truth',
      'A Three Wheeled Revolution',
      'Didi',
      'Stammer',
      'When a Sapling is Planted',
      'Rice',
      'Dangers of Drug Abuse',
      'Post Early for Christmas',
      'This is Going to Hurt Just a Little Bit',
      'Crime and Punishment',
    ],
  },
  {
    id: 'malayalam',
    name: 'Malayalam (Second Language)',
    shortName: 'Malayalam',
    isMalayalam: true,
    chapters: [
      'കണ്ണാടി കാണ്മോളവും',
      'പ്രകാശം ജലം പോലെ ആണ്',
      'കിരാതവൃത്തം',
      'അവകാശങ്ങളുടെ പ്രശ്നം',
      'കേശിനീമൊഴി',
      'അഗ്നിവർണന്റെ കാലുകൾ',
      'പദത്തിന്റെ പഥത്തിൽ',
      'മാപ്പിളപ്പാട്ടിലെ കേരളീയത',
      'കൊള്ളിവാക്കല്ലാത്തൊന്നും',
      'ഗൗളിജന്മം',
      'തേങ്ങ',
      'ബദരിയും പരിസരങ്ങളും',
      'യമുനോത്രിയുടെ ഊഷ്മളതയിൽ',
      'വാങ്മയത്തിന്റെ ഹൃദയത്തുടിപ്പുകൾ',
      'മാധ്യമവിചാരം',
      'നവമാധ്യമങ്ങൾ ശക്തിയും സാധ്യതയും',
      'കൈയൊപ്പില്ലാത്ത സന്ദേശം',
    ],
  },
] as const;

export const SUBJECT_NAMES = SYLLABUS.map((s) => s.name);

export function getSubjectSpec(subjectName: string): SubjectSpec | undefined {
  return SYLLABUS.find(
    (s) => s.name.toLowerCase() === subjectName.trim().toLowerCase()
  );
}

export interface QuestionRecord {
  id: string;
  subject: string;
  chapter: string;
  section_type: SectionType;
  question_text: string;
  options: string[];
  correct_index: number;
  explanation: string;
  source_year: string | null;
  created_at: string;
}

export interface QuestionDraft {
  id?: string;
  subject: string;
  chapter: string;
  section_type: SectionType;
  question_text: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  source_year?: string;
}

export interface StudentRecord {
  id: string;
  display_name: string;
  normalized_name: string;
  created_at: string;
}

export interface LeaderboardEntry {
  student_id: string;
  display_name: string;
  attempts_count: number;
  total_correct: number;
  total_questions: number;
  best_percentage: number;
  avg_percentage: number;
  last_attempt_at: string;
}

export interface QuizSubmissionResult {
  attempt_id: string;
  score: number;
  total: number;
  percentage: number;
  reviews: {
    question_id: string;
    selected_index: number;
    correct_index: number;
    is_correct: boolean;
    explanation: string;
  }[];
}

export interface PyqPaperRecord {
  id: string;
  title: string;
  subject: string;
  section_type: SectionType;
  exam_year: string | null;
  file_name: string;
  mime_type: string;
  file_size: number;
  created_at: string;
}
