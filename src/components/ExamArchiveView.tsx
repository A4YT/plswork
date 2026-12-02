import React, { useState } from 'react';
import { Eye, EyeOff, Play, BookOpen } from 'lucide-react';
import { QuestionRecord, SectionType } from '../data/syllabus';
import { hasMalayalamChars } from '../api/client';

interface ExamArchiveViewProps {
  questions: QuestionRecord[];
  subject: string;
  sectionType: SectionType | 'All';
  onStartQuizFromHere: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function ExamArchiveView({
  questions,
  subject,
  sectionType,
  onStartQuizFromHere,
}: ExamArchiveViewProps) {
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const revealAll = () => {
    const next: Record<string, boolean> = {};
    for (const q of questions) next[q.id] = true;
    setRevealedIds(next);
  };

  const hideAll = () => setRevealedIds({});

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#121824] border border-[#232D3F] rounded-2xl p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            {subject === 'All' ? 'All Subjects' : subject} — {sectionType === 'All' ? 'All Exam Sections' : sectionType}
          </h2>
          <p className="text-sm text-slate-400">
            <span className="font-mono tabular-nums text-slate-200">{questions.length}</span>{' '}
            {questions.length === 1 ? 'question' : 'questions'} ready for revision
          </p>
        </div>

        {questions.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={Object.keys(revealedIds).some((k) => revealedIds[k]) ? hideAll : revealAll}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-200 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {Object.keys(revealedIds).some((k) => revealedIds[k]) ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  <span>Hide Answers</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  <span>Reveal All</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onStartQuizFromHere}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 transition-colors duration-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" />
              <span>Practice as Quiz</span>
            </button>
          </div>
        )}
      </div>

      {questions.length === 0 ? (
        <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-8 text-center">
          <BookOpen className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="mt-3 text-base font-medium text-slate-100">
            No questions match this filter yet
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Select another chapter or exam section, or upload past paper questions in Upload Bank.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {questions.map((q, idx) => {
            const revealed = Boolean(revealedIds[q.id]);
            const isMal =
              q.subject.includes('Malayalam') || hasMalayalamChars(q.question_text);

            return (
              <article
                key={q.id}
                className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono tabular-nums text-slate-300">#{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{q.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span className={hasMalayalamChars(q.chapter) ? 'malayalam-text' : ''}>
                      {q.chapter}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-amber-400">{q.section_type}</span>
                    {q.source_year && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{q.source_year}</span>
                      </>
                    )}
                  </div>
                </div>

                <h3
                  className={`mt-2.5 text-base sm:text-lg font-semibold text-slate-100 ${
                    isMal ? 'malayalam-text' : ''
                  }`}
                >
                  {q.question_text}
                </h3>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                  {q.options.map((opt, oIdx) => {
                    const isAnswer = revealed && oIdx === q.correct_index;
                    return (
                      <div
                        key={oIdx}
                        className={`px-3.5 py-2.5 rounded-xl border flex items-start gap-2.5 ${
                          isAnswer
                            ? 'border-emerald-500/50 bg-emerald-950/50 text-emerald-100 font-medium'
                            : 'border-[#232D3F] bg-[#0B0F17] text-slate-300'
                        } ${hasMalayalamChars(opt) ? 'malayalam-text' : ''}`}
                      >
                        <span className="font-mono text-xs mt-0.5 shrink-0 text-slate-500">
                          {LETTERS[oIdx]}.
                        </span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleReveal(q.id)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-xl border border-[#2B374D] bg-[#182030] hover:bg-[#1E293B] text-xs font-medium text-slate-200 transition-colors duration-100 flex items-center gap-1.5"
                  >
                    {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{revealed ? 'Hide Answer' : 'Show Answer & Explanation'}</span>
                  </button>
                </div>

                {revealed && (
                  <div className="mt-3 pt-3 border-t border-[#232D3F] text-sm text-slate-300">
                    <span className="font-semibold text-emerald-400">
                      Answer ({LETTERS[q.correct_index]}):{' '}
                    </span>
                    <span className={hasMalayalamChars(q.explanation) ? 'malayalam-text' : ''}>
                      {q.explanation}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
