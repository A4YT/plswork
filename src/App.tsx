import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutGrid,
  BookOpen,
  Trophy,
  UploadCloud,
  User,
  LogOut,
  ArrowLeft,
  FileText,
} from 'lucide-react';
import {
  QuestionRecord,
  SECTION_TYPES,
  SectionType,
  SYLLABUS,
  StudentRecord,
  getSubjectSpec,
} from './data/syllabus';
import {
  QuestionStat,
  fetchQuestionStats,
  fetchQuestions,
  fetchSession,
  hasMalayalamChars,
  logoutStudent,
} from './api/client';
import { NameLoginModal } from './components/NameLoginModal';
import { DashboardView } from './components/DashboardView';
import { QuizRunner } from './components/QuizRunner';
import { ExamArchiveView } from './components/ExamArchiveView';
import { LeaderboardView } from './components/LeaderboardView';
import { OwnerUploadView } from './components/OwnerUploadView';
import { PyqLibraryView } from './components/PyqLibraryView';

type ActiveTab = 'dashboard' | 'study' | 'pyqs' | 'leaderboard' | 'upload';
type StudyMode = 'quiz' | 'archive';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown) {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Something went wrong loading the page.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#121824] border border-[#232D3F] rounded-2xl p-6 space-y-4">
            <h1 className="text-lg font-semibold text-slate-100">Plus Two Desk</h1>
            <p className="text-sm text-rose-200 bg-rose-950/60 border border-rose-500/40 rounded-xl p-3">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <PlusTwoDeskApp />
    </AppErrorBoundary>
  );
}

function PlusTwoDeskApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [studyMode, setStudyMode] = useState<StudyMode>('quiz');

  // Student session (kept in React memory + HttpOnly server cookie)
  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [studentToken, setStudentToken] = useState<string | null>(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginReason, setLoginReason] = useState<string | undefined>(undefined);

  // Owner bearer token (held strictly in React memory)
  const [ownerToken, setOwnerToken] = useState<string | null>(null);

  // Study filters
  const [selectedSubject, setSelectedSubject] = useState<string>(SYLLABUS[0].name);
  const [selectedChapter, setSelectedChapter] = useState<string>('All');
  const [selectedSection, setSelectedSection] = useState<SectionType>('Quiz');

  // Loaded questions & stats
  const [questions, setQuestions] = useState<QuestionRecord[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  const [stats, setStats] = useState<QuestionStat[]>([]);
  const [leaderboardRefresh, setLeaderboardRefresh] = useState(0);

  // Restore server cookie session on initial load
  useEffect(() => {
    fetchSession()
      .then((res) => {
        if (res.student) {
          setStudent(res.student);
          setStudentToken(res.token);
        }
      })
      .catch(() => {
        // user remains signed out until entering a name
      });
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const list = await fetchQuestionStats();
      setStats(list);
    } catch {
      // non-fatal
    }
  }, []);

  const loadFilteredQuestions = useCallback(async () => {
    setLoadingQuestions(true);
    setQuestionsError(null);
    try {
      const list = await fetchQuestions({
        subject: selectedSubject,
        chapter: selectedChapter,
        section_type: selectedSection,
      });
      setQuestions(list);
    } catch (err) {
      setQuestionsError(
        err instanceof Error ? err.message : 'Could not load questions.'
      );
    } finally {
      setLoadingQuestions(false);
    }
  }, [selectedSubject, selectedChapter, selectedSection]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (activeTab === 'study') {
      loadFilteredQuestions();
    }
  }, [activeTab, loadFilteredQuestions]);

  const handleSelectSubject = (subjectName: string) => {
    setSelectedSubject(subjectName);
    setSelectedChapter('All');
  };

  const handleLaunchSection = (section: SectionType, mode: StudyMode) => {
    setSelectedSection(section);
    setStudyMode(mode);
    setActiveTab('study');
  };

  const handleLaunchSubject = (subjectName: string) => {
    setSelectedSubject(subjectName);
    setSelectedChapter('All');
    setStudyMode('quiz');
    setActiveTab('study');
  };

  const handleOpenLogin = (reason?: string) => {
    setLoginReason(reason);
    setLoginOpen(true);
  };

  const handleSignOut = async () => {
    await logoutStudent();
    setStudent(null);
    setStudentToken(null);
  };

  const subjectSpec = useMemo(
    () => getSubjectSpec(selectedSubject) ?? SYLLABUS[0],
    [selectedSubject]
  );

  const countForSubject = useCallback(
    (subjName: string) =>
      stats
        .filter((s) => s.subject === subjName)
        .reduce((acc, s) => acc + s.count, 0),
    [stats]
  );

  const countForSection = useCallback(
    (sec: SectionType) =>
      stats
        .filter((s) => s.subject === selectedSubject && s.section_type === sec)
        .reduce((acc, s) => acc + s.count, 0),
    [stats, selectedSubject]
  );

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#0B0F17] text-slate-100 pb-20 md:pb-0">
      {/* Desktop Left Sidebar (Navigation + Sign-In Session) */}
      <aside
        aria-label="Sidebar navigation"
        className="hidden md:flex md:flex-col md:w-64 md:shrink-0 md:sticky md:top-0 md:h-screen bg-[#121824] border-r border-[#232D3F] p-4 justify-between gap-6"
      >
        <div className="space-y-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('dashboard');
            }}
            className="block px-2 pt-1 font-display text-xl font-bold tracking-tight text-slate-100 whitespace-nowrap"
          >
            Plus Two Desk
          </a>

          <nav aria-label="Primary navigation" className="space-y-1">
            {(
              [
                ['dashboard', 'Dashboard', LayoutGrid],
                ['study', 'Study', BookOpen],
                ['pyqs', 'PYQs', FileText],
                ['leaderboard', 'Leaderboard', Trophy],
                ['upload', 'Upload Bank', UploadCloud],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl text-sm font-medium transition-colors duration-100 flex items-center gap-3 whitespace-nowrap ${
                    active
                      ? 'bg-[#182030] text-teal-400 border border-[#2B374D] font-semibold'
                      : 'text-slate-300 hover:bg-[#182030]/60 hover:text-slate-100 border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sign-In / Active Student Session inside Left Sidebar */}
        <div className="pt-4 border-t border-[#232D3F]">
          {student ? (
            <div className="p-3 rounded-xl bg-[#0B0F17] border border-[#232D3F] space-y-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#182030] border border-[#2B374D] flex items-center justify-center text-teal-400 shrink-0">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">Signed in</div>
                  <div className="text-sm font-semibold text-slate-100 truncate">
                    {student.display_name}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenLogin('Switch or join with another name')}
                  className="flex-1 min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#2B374D] bg-[#182030] text-xs font-medium text-slate-200 hover:bg-[#1E293B] transition-colors duration-100 whitespace-nowrap"
                >
                  Switch
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-[#2B374D] bg-[#182030] text-xs font-medium text-slate-400 hover:text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Out</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-[#0B0F17] border border-[#232D3F] space-y-2.5">
              <p className="text-xs text-slate-400">
                Enter your name to save quiz scores on the leaderboard.
              </p>
              <button
                type="button"
                onClick={() => handleOpenLogin()}
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 transition-colors duration-100 whitespace-nowrap"
              >
                Sign In
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Compact Top Bar (Hidden on Desktop) */}
      <header className="md:hidden sticky top-0 z-30 bg-[#0B0F17] border-b border-[#232D3F] px-4 h-13 flex items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveTab('dashboard');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          Plus Two Desk
        </a>

        <div className="flex items-center gap-1.5 shrink-0">
          {student ? (
            <>
              <button
                type="button"
                onClick={() => handleOpenLogin('Switch or join with another name')}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#2B374D] bg-[#121824] text-xs font-medium text-slate-100 flex items-center gap-1.5 max-w-[150px] whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span className="truncate">{student.display_name}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                aria-label="Sign out"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenLogin()}
              className="min-h-[40px] px-4 py-1.5 rounded-xl bg-teal-500 text-slate-950 text-xs font-semibold hover:bg-teal-400 whitespace-nowrap"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      <main id="top" className="flex-1 min-w-0 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        {activeTab === 'dashboard' && (
          <DashboardView
            student={student}
            stats={stats}
            onLaunchSection={handleLaunchSection}
            onLaunchSubject={handleLaunchSubject}
            onOpenPyqs={() => setActiveTab('pyqs')}
            onOpenLeaderboard={() => setActiveTab('leaderboard')}
            onOpenUpload={() => setActiveTab('upload')}
            onOpenLogin={() => handleOpenLogin()}
          />
        )}

        {activeTab === 'study' && (
          <div className="space-y-4">
            {/* Compact Study Workspace Header + Mode Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#232D3F] bg-[#121824] text-xs sm:text-sm font-medium text-slate-300 hover:text-slate-100 hover:bg-[#182030] transition-colors duration-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>All Subjects & Shortcuts</span>
              </button>

              <div className="flex items-center gap-1 p-1 bg-[#121824] border border-[#232D3F] rounded-xl">
                <button
                  type="button"
                  onClick={() => setStudyMode('quiz')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors duration-100 whitespace-nowrap shrink-0 ${
                    studyMode === 'quiz'
                      ? 'bg-teal-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Practice Quiz
                </button>
                <button
                  type="button"
                  onClick={() => setStudyMode('archive')}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors duration-100 whitespace-nowrap shrink-0 ${
                    studyMode === 'archive'
                      ? 'bg-teal-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  Exam Archive
                </button>
              </div>
            </div>

            {/* Subject Quick Switcher */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {SYLLABUS.map((subj) => {
                const active = subj.name === selectedSubject;
                const cnt = countForSubject(subj.name);
                return (
                  <button
                    key={subj.id}
                    type="button"
                    onClick={() => handleSelectSubject(subj.name)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-sm font-medium transition-colors duration-100 whitespace-nowrap shrink-0 flex items-center gap-2 ${
                      active
                        ? 'bg-slate-100 text-slate-950 border-slate-100 font-semibold'
                        : 'bg-[#121824] text-slate-300 border-[#232D3F] hover:bg-[#182030]'
                    }`}
                  >
                    <span>{subj.shortName}</span>
                    <span
                      className={`font-mono tabular-nums text-xs ${
                        active ? 'text-slate-600' : 'text-slate-500'
                      }`}
                    >
                      {cnt}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Chapter & 4 Exam Section Filters */}
            <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="chapter-filter"
                  className="block text-xs font-medium text-slate-400 mb-1"
                >
                  Chapter — {subjectSpec.name}
                </label>
                <select
                  id="chapter-filter"
                  value={selectedChapter}
                  onChange={(e) => setSelectedChapter(e.target.value)}
                  className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 focus:outline-none focus:border-teal-400 ${
                    subjectSpec.isMalayalam || hasMalayalamChars(selectedChapter)
                      ? 'malayalam-text'
                      : ''
                  }`}
                >
                  <option value="All">
                    All Chapters ({subjectSpec.chapters.length})
                  </option>
                  {subjectSpec.chapters.map((ch, idx) => (
                    <option key={ch} value={ch}>
                      {idx + 1}. {ch}
                    </option>
                  ))}
                </select>
              </div>

              <div className="shrink-0">
                <span className="block text-xs font-medium text-slate-400 mb-1">
                  Exam Section
                </span>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B0F17] border border-[#232D3F] rounded-xl">
                  {SECTION_TYPES.map((sec) => {
                    const active = selectedSection === sec;
                    const cnt = countForSection(sec);
                    return (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setSelectedSection(sec)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors duration-100 whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                          active
                            ? 'bg-[#182030] text-slate-50 border border-[#2B374D]'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <span>{sec}</span>
                        <span className="font-mono tabular-nums text-xs text-slate-500">
                          {cnt}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {loadingQuestions ? (
              <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-8 text-center text-sm text-slate-400">
                Loading {selectedSubject} · {selectedSection} questions...
              </div>
            ) : questionsError ? (
              <div className="bg-rose-950/60 border border-rose-500/40 rounded-2xl p-6 text-sm text-rose-200">
                {questionsError}
              </div>
            ) : studyMode === 'quiz' ? (
              <QuizRunner
                questions={questions}
                subject={selectedSubject}
                chapter={selectedChapter}
                sectionType={selectedSection}
                student={student}
                studentToken={studentToken}
                onRequestLogin={(reason) => handleOpenLogin(reason)}
                onSubmitted={() => setLeaderboardRefresh((n) => n + 1)}
                onViewLeaderboard={() => setActiveTab('leaderboard')}
              />
            ) : (
              <ExamArchiveView
                questions={questions}
                subject={selectedSubject}
                sectionType={selectedSection}
                onStartQuizFromHere={() => setStudyMode('quiz')}
              />
            )}
          </div>
        )}

        {activeTab === 'pyqs' && (
          <PyqLibraryView
            onOpenUpload={() => setActiveTab('upload')}
            refreshSignal={leaderboardRefresh}
          />
        )}

        {activeTab === 'leaderboard' && (
          <LeaderboardView
            currentStudent={student}
            refreshSignal={leaderboardRefresh}
          />
        )}

        {activeTab === 'upload' && (
          <OwnerUploadView
            ownerToken={ownerToken}
            onOwnerTokenChange={setOwnerToken}
            onQuestionsChanged={() => {
              loadStats();
              loadFilteredQuestions();
            }}
          />
        )}
      </main>

      {/* Solid Dark Mobile Bottom Thumb-Zone Tab Bar (Zero blur, <= 15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#121824] border-t border-[#232D3F]"
      >
        <div className="grid grid-cols-5 h-16">
          {(
            [
              ['dashboard', 'Home', LayoutGrid],
              ['study', 'Study', BookOpen],
              ['pyqs', 'PYQs', FileText],
              ['leaderboard', 'Ranks', Trophy],
              ['upload', 'Upload', UploadCloud],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors duration-100 ${
                  active ? 'text-teal-400 font-semibold' : 'text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Name-Only Sign-In Modal */}
      <NameLoginModal
        open={loginOpen}
        onClose={() => setLoginOpen(false)}
        promptReason={loginReason}
        onAuthenticated={(stu, token) => {
          setStudent(stu);
          setStudentToken(token);
        }}
      />
    </div>
  );
}
