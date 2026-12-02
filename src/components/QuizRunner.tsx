import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Trophy,
  BookOpenCheck,
} from 'lucide-react';
import {
  QuestionRecord,
  QuizSubmissionResult,
  SectionType,
  StudentRecord,
} from '../data/syllabus';
import { hasMalayalamChars, submitQuizAttempt } from '../api/client';

interface QuizRunnerProps {
  questions: QuestionRecord[];
  subject: string;
  chapter: string;
  sectionType: SectionType;
  student: StudentRecord | null;
  studentToken: string | null;
  onRequestLogin: (reason: string) => void;
  onSubmitted: () => void;
  onViewLeaderboard: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function QuizRunner({
  questions,
  subject,
  chapter,
  sectionType,
  student,
  studentToken,
  onRequestLogin,
  onSubmitted,
  onViewLeaderboard,
}: QuizRunnerProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizSubmissionResult | null>(null);

  const questionSignature = useMemo(
    () => questions.map((q) => q.id).join(','),
    [questions]
  );
  const [lastSignature, setLastSignature] = useState(questionSignature);
  if (questionSignature !== lastSignature) {
    setLastSignature(questionSignature);
    setCurrentIdx(0);
    setSelectedMap({});
    setResult(null);
    setSubmitError(null);
  }

  if (questions.length === 0) {
    return (
      <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-8 text-center">
        <BookOpenCheck className="w-8 h-8 text-slate-500 mx-auto" />
        <h3 className="mt-3 text-lg font-semibold text-slate-100">
          No questions in this selection yet
        </h3>
        <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
          Try selecting “All Chapters”, switch exam section, or upload new questions in Upload Bank.
        </p>
      </div>
    );
  }

  const answeredCount = Object.keys(selectedMap).length;
  const currentQ = questions[Math.min(currentIdx, questions.length - 1)];

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    setSelectedMap((prev) => ({ ...prev, [questionId]: optionIdx }));
    setSubmitError(null);
  };

  const handleSubmitQuiz = async () => {
    if (!student) {
      onRequestLogin('Enter your name to save your quiz score to the leaderboard.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const answers = questions.map((q) => ({
        question_id: q.id,
        selected_index: selectedMap[q.id] ?? -1,
      }));
      const res = await submitQuizAttempt(
        {
          subject,
          chapter,
          section_type: sectionType,
          answers,
        },
        studentToken
      );
      setResult(res);
      onSubmitted();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetake = () => {
    setSelectedMap({});
    setCurrentIdx(0);
    setResult(null);
    setSubmitError(null);
  };

  if (result) {
    const reviewMap = new Map(result.reviews.map((r) => [r.question_id, r]));
    return (
      <div className="space-y-6">
        <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[#232D3F]">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span>{subject}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-400">{sectionType}</span>
                <span aria-hidden="true">·</span>
                <span>{student?.display_name}</span>
              </div>
              <h2 className="mt-1.5 text-2xl sm:text-3xl font-semibold text-slate-100">
                Score: <span className="font-mono tabular-nums">{result.score}/{result.total}</span>{' '}
                <span className="text-teal-400 font-mono tabular-nums">({result.percentage}%)</span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleRetake}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Retake Quiz</span>
              </button>
              <button
                type="button"
                onClick={onViewLeaderboard}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 transition-colors duration-100 flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <Trophy className="w-4 h-4" />
                <span>View Leaderboard</span>
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-5">
            <h3 className="text-base font-semibold text-slate-100">
              Answer Key & Explanations
            </h3>
            {questions.map((q, idx) => {
              const rev = reviewMap.get(q.id);
              const isCorrect = rev?.is_correct ?? false;
              const selectedIdx = rev?.selected_index ?? -1;
              const isMal =
                q.subject.includes('Malayalam') || hasMalayalamChars(q.question_text);

              return (
                <div
                  key={q.id}
                  className="p-4 sm:p-5 rounded-xl border border-[#232D3F] bg-[#0B0F17]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">
                      Question {idx + 1} · {q.chapter}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold ${
                        isCorrect ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                      <span>{isCorrect ? 'Correct' : 'Incorrect'}</span>
                    </span>
                  </div>

                  <p
                    className={`mt-2 text-base font-medium text-slate-100 ${
                      isMal ? 'malayalam-text' : ''
                    }`}
                  >
                    {q.question_text}
                  </p>

                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                    {q.options.map((opt, oIdx) => {
                      const isRightOpt = oIdx === q.correct_index;
                      const isUserPick = oIdx === selectedIdx;
                      let stateStyle = 'border-[#232D3F] bg-[#121824] text-slate-300';
                      if (isRightOpt) {
                        stateStyle =
                          'border-emerald-500/50 bg-emerald-950/50 text-emerald-100 font-medium';
                      } else if (isUserPick && !isRightOpt) {
                        stateStyle = 'border-rose-500/50 bg-rose-950/50 text-rose-200';
                      }

                      return (
                        <div
                          key={oIdx}
                          className={`px-3 py-2.5 rounded-lg border flex items-start gap-2 ${stateStyle} ${
                            hasMalayalamChars(opt) ? 'malayalam-text' : ''
                          }`}
                        >
                          <span className="font-mono text-xs mt-0.5 shrink-0 text-slate-400">
                            {OPTION_LETTERS[oIdx]}.
                          </span>
                          <span className="flex-1">{opt}</span>
                          {isRightOpt && (
                            <span className="text-xs font-semibold text-emerald-400 shrink-0">
                              Answer
                            </span>
                          )}
                          {isUserPick && !isRightOpt && (
                            <span className="text-xs font-semibold text-rose-400 shrink-0">
                              Your pick
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 pt-3 border-t border-[#232D3F] text-sm text-slate-300">
                    <span className="font-semibold text-slate-100">Explanation: </span>
                    <span className={hasMalayalamChars(q.explanation) ? 'malayalam-text' : ''}>
                      {rev?.explanation || q.explanation}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const isMal =
    currentQ.subject.includes('Malayalam') || hasMalayalamChars(currentQ.question_text);
  const selectedForCurrent = selectedMap[currentQ.id];
  const progressPct = Math.round(((currentIdx + 1) / questions.length) * 100);

  return (
    <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-8">
      {/* Progress & Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-slate-200">{currentQ.subject}</span>
          <span aria-hidden="true">·</span>
          <span className={hasMalayalamChars(currentQ.chapter) ? 'malayalam-text' : ''}>
            {currentQ.chapter}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-400">{currentQ.section_type}</span>
          {currentQ.source_year && (
            <>
              <span aria-hidden="true">·</span>
              <span>{currentQ.source_year}</span>
            </>
          )}
        </div>
        <span className="font-mono tabular-nums text-slate-300">
          Question {currentIdx + 1} of {questions.length} · {answeredCount} answered
        </span>
      </div>

      {/* Progress Bar (compositor transform only) */}
      <div className="mt-3 h-1.5 w-full bg-[#1E293B] rounded-full overflow-hidden">
        <div
          className="h-full bg-teal-400 transition-transform duration-150 origin-left"
          style={{ transform: `scaleX(${progressPct / 100})` }}
        />
      </div>

      {/* Question Prompt */}
      <div className="mt-6">
        <h3
          className={`text-lg sm:text-xl font-semibold text-slate-100 leading-relaxed ${
            isMal ? 'malayalam-text' : ''
          }`}
        >
          {currentQ.question_text}
        </h3>

        <div className="mt-5 grid grid-cols-1 gap-3">
          {currentQ.options.map((option, idx) => {
            const isSelected = selectedForCurrent === idx;
            const optMal = hasMalayalamChars(option);

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelectOption(currentQ.id, idx)}
                className={`w-full min-h-[52px] px-4 py-3.5 rounded-xl border text-left transition-colors duration-100 flex items-start gap-3.5 ${
                  isSelected
                    ? 'border-teal-400 bg-teal-950/50 text-slate-50'
                    : 'border-[#232D3F] bg-[#0B0F17] text-slate-200 hover:bg-[#182030] hover:border-[#334155]'
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected
                      ? 'bg-teal-400 text-slate-950'
                      : 'bg-[#182030] text-slate-300 border border-[#2B374D]'
                  }`}
                >
                  {OPTION_LETTERS[idx]}
                </span>
                <span className={`text-sm sm:text-base flex-1 ${optMal ? 'malayalam-text' : ''}`}>
                  {option}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {submitError && (
        <p className="mt-4 text-sm text-rose-200 bg-rose-950/60 border border-rose-500/40 rounded-xl px-3.5 py-2.5">
          {submitError}
        </p>
      )}

      {/* Question Jumper Dots + Controls */}
      <div className="mt-6 pt-5 border-t border-[#232D3F] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {questions.map((q, idx) => {
            const answered = selectedMap[q.id] !== undefined;
            const active = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                aria-label={`Jump to question ${idx + 1}`}
                className={`min-w-[38px] min-h-[38px] px-2 rounded-lg font-mono text-xs font-semibold transition-colors duration-100 ${
                  active
                    ? 'bg-slate-100 text-slate-950'
                    : answered
                      ? 'bg-teal-950/80 text-teal-300 border border-teal-500/40'
                      : 'bg-[#182030] text-slate-400 hover:bg-[#1E293B]'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-200 hover:bg-[#1E293B] disabled:opacity-40 transition-colors duration-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Previous</span>
          </button>

          {currentIdx < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-950 text-sm font-semibold hover:bg-white transition-colors duration-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <span>Next</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitQuiz}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 disabled:opacity-60 transition-colors duration-100 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <span>{submitting ? 'Scoring...' : `Submit Quiz (${answeredCount}/${questions.length})`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
