import React from 'react';
import {
  ArrowUpRight,
  BookOpenCheck,
  Calendar,
  FileCheck2,
  Award,
  Trophy,
  UploadCloud,
  FileText,
} from 'lucide-react';
import {
  SECTION_TYPES,
  SectionType,
  SYLLABUS,
  StudentRecord,
} from '../data/syllabus';
import { QuestionStat } from '../api/client';

interface DashboardViewProps {
  student: StudentRecord | null;
  stats: QuestionStat[];
  onLaunchSection: (section: SectionType, mode: 'quiz' | 'archive') => void;
  onLaunchSubject: (subjectName: string) => void;
  onOpenPyqs: () => void;
  onOpenLeaderboard: () => void;
  onOpenUpload: () => void;
  onOpenLogin: () => void;
}

const SECTION_META: Record<
  SectionType,
  { subtitle: string; mode: 'quiz' | 'archive'; icon: React.ComponentType<{ className?: string }> }
> = {
  Quiz: {
    subtitle: 'Timed practice MCQs & instant scoring',
    mode: 'quiz',
    icon: BookOpenCheck,
  },
  'Christmas Exam': {
    subtitle: 'Second-term December paper questions',
    mode: 'archive',
    icon: Calendar,
  },
  'Model Exam': {
    subtitle: 'Pre-board model revision bank',
    mode: 'archive',
    icon: FileCheck2,
  },
  'Public Exam': {
    subtitle: 'Kerala HSE March & SAY PYQs',
    mode: 'archive',
    icon: Award,
  },
};

export function DashboardView({
  student,
  stats,
  onLaunchSection,
  onLaunchSubject,
  onOpenPyqs,
  onOpenLeaderboard,
  onOpenUpload,
  onOpenLogin,
}: DashboardViewProps) {
  const totalQuestions = stats.reduce((sum, item) => sum + item.count, 0);

  const countForSection = (section: SectionType) =>
    stats
      .filter((s) => s.section_type === section)
      .reduce((sum, s) => sum + s.count, 0);

  const countForSubject = (subjectName: string) =>
    stats
      .filter((s) => s.subject === subjectName)
      .reduce((sum, s) => sum + s.count, 0);

  return (
    <div className="space-y-6">
      {/* Compact Welcome & Quick Stats Strip */}
      <section className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-6 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-teal-400">
            Kerala Plus Two · Class 12 Commerce & Languages
          </p>
          <h1 className="mt-1 font-display text-xl sm:text-2xl font-bold tracking-tight text-slate-100">
            {student ? `Ready to revise, ${student.display_name}` : 'Plus Two Quick-Launch Desk'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            <span className="font-mono tabular-nums text-slate-200">{totalQuestions}</span>{' '}
            questions across{' '}
            <span className="font-mono tabular-nums text-slate-200">7</span> subjects and{' '}
            <span className="font-mono tabular-nums text-slate-200">4</span> exam sections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!student && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="md:hidden min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 transition-colors duration-100 whitespace-nowrap"
            >
              Sign In with Name
            </button>
          )}
          <button
            type="button"
            onClick={onOpenPyqs}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#182030] border border-[#2B374D] text-sm font-medium text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-2 whitespace-nowrap"
          >
            <FileText className="w-4 h-4 text-teal-400" />
            <span>PYQ Papers</span>
          </button>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#182030] border border-[#2B374D] text-sm font-medium text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-2 whitespace-nowrap"
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Leaderboard</span>
          </button>
          <button
            type="button"
            onClick={onOpenUpload}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#182030] border border-[#2B374D] text-sm font-medium text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-2 whitespace-nowrap"
          >
            <UploadCloud className="w-4 h-4 text-teal-400" />
            <span>Upload</span>
          </button>
        </div>
      </section>

      {/* 4 Exam Section Shortcuts */}
      <section aria-labelledby="exam-shortcuts-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="exam-shortcuts-heading"
            className="text-base sm:text-lg font-semibold text-slate-100"
          >
            Exam Shortcuts
          </h2>
          <span className="text-xs text-slate-400">Tap any section to start</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SECTION_TYPES.map((sec) => {
            const meta = SECTION_META[sec];
            const Icon = meta.icon;
            const count = countForSection(sec);
            return (
              <button
                key={sec}
                type="button"
                onClick={() => onLaunchSection(sec, meta.mode)}
                className="min-h-[104px] text-left bg-[#121824] hover:bg-[#182030] border border-[#232D3F] hover:border-teal-500/60 rounded-2xl p-4 sm:p-5 transition-colors duration-100 flex flex-col justify-between gap-3 group"
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="w-9 h-9 rounded-xl bg-[#182030] border border-[#2B374D] flex items-center justify-center text-teal-400">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="font-mono tabular-nums text-xs font-medium text-slate-400">
                    {count} Qs
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-base font-semibold text-slate-100">
                      {sec}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-teal-400 shrink-0" />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{meta.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 7-Subject Quick Launcher */}
      <section aria-labelledby="subjects-launcher-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="subjects-launcher-heading"
            className="text-base sm:text-lg font-semibold text-slate-100"
          >
            All 7 Subjects
          </h2>
          <span className="text-xs text-slate-400">Select a subject & chapter</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SYLLABUS.map((subj, idx) => {
            const qCount = countForSubject(subj.name);
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => onLaunchSubject(subj.name)}
                className="min-h-[88px] text-left bg-[#121824] hover:bg-[#182030] border border-[#232D3F] hover:border-teal-500/60 rounded-2xl p-4 sm:p-5 transition-colors duration-100 flex items-center justify-between gap-4 group"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {String(idx + 1).padStart(2, '0')} · {subj.chapters.length} chapters
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-100 truncate">
                    {subj.name}
                  </h3>
                  <div className="mt-1 text-xs text-teal-400 font-mono tabular-nums">
                    {qCount} saved {qCount === 1 ? 'question' : 'questions'}
                  </div>
                </div>
                <ArrowUpRight className="w-5 h-5 text-slate-500 group-hover:text-teal-400 shrink-0" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
