import React, { useEffect, useState } from 'react';
import { Trophy, RefreshCw } from 'lucide-react';
import {
  LeaderboardEntry,
  SECTION_TYPES,
  SUBJECT_NAMES,
  StudentRecord,
} from '../data/syllabus';
import { fetchLeaderboard } from '../api/client';

interface LeaderboardViewProps {
  currentStudent: StudentRecord | null;
  refreshSignal: number;
}

export function LeaderboardView({
  currentStudent,
  refreshSignal,
}: LeaderboardViewProps) {
  const [subject, setSubject] = useState<string>('All');
  const [sectionType, setSectionType] = useState<string>('All');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLeaderboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchLeaderboard({ subject, section_type: sectionType });
      setEntries(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load leaderboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subject, sectionType, refreshSignal]);

  return (
    <div className="space-y-5">
      <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-100">
              Friends Leaderboard
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Ranked by average score, total correct answers, and completed quizzes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="sr-only" htmlFor="lb-subject">
              Filter leaderboard by subject
            </label>
            <select
              id="lb-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 focus:outline-none focus:border-teal-400"
            >
              <option value="All">All Subjects</option>
              {SUBJECT_NAMES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="lb-section">
              Filter leaderboard by exam section
            </label>
            <select
              id="lb-section"
              value={sectionType}
              onChange={(e) => setSectionType(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 focus:outline-none focus:border-teal-400"
            >
              <option value="All">All Sections</option>
              {SECTION_TYPES.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={loadLeaderboard}
              aria-label="Refresh leaderboard"
              className="min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-slate-200 hover:bg-[#1E293B] transition-colors duration-100 flex items-center justify-center"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-950/60 border border-rose-500/40 rounded-2xl p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {!loading && entries.length === 0 ? (
        <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-10 text-center">
          <Trophy className="w-8 h-8 text-amber-400 mx-auto" />
          <h3 className="mt-3 text-lg font-semibold text-slate-100">
            No quiz attempts recorded here yet
          </h3>
          <p className="mt-1 text-sm text-slate-400 max-w-md mx-auto">
            Sign in with your name and complete a quiz in this filter to claim the first spot on the leaderboard.
          </p>
        </div>
      ) : (
        <div className="bg-[#121824] border border-[#232D3F] rounded-2xl overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#232D3F] bg-[#182030] text-xs font-semibold text-slate-300">
                  <th className="py-3.5 px-5">Rank</th>
                  <th className="py-3.5 px-5">Student</th>
                  <th className="py-3.5 px-5 text-right">Quizzes</th>
                  <th className="py-3.5 px-5 text-right">Score</th>
                  <th className="py-3.5 px-5 text-right">Average</th>
                  <th className="py-3.5 px-5 text-right">Best</th>
                  <th className="py-3.5 px-5 text-right">Last Active</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232D3F] text-sm">
                {entries.map((entry, idx) => {
                  const isSelf = currentStudent?.id === entry.student_id;
                  return (
                    <tr
                      key={entry.student_id}
                      className={isSelf ? 'bg-teal-950/40' : 'hover:bg-[#182030]/60'}
                    >
                      <td className="py-3.5 px-5 font-mono tabular-nums font-semibold text-slate-100">
                        #{idx + 1}
                      </td>
                      <td className="py-3.5 px-5 font-medium text-slate-100">
                        {entry.display_name}
                        {isSelf && (
                          <span className="ml-2 text-xs text-teal-400 font-semibold">
                            (You)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-300">
                        {entry.attempts_count}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-300">
                        {entry.total_correct}/{entry.total_questions}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums font-semibold text-teal-400">
                        {entry.avg_percentage}%
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums text-slate-300">
                        {entry.best_percentage}%
                      </td>
                      <td className="py-3.5 px-5 text-right text-xs text-slate-400">
                        {new Date(entry.last_attempt_at).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden divide-y divide-[#232D3F]">
            {entries.map((entry, idx) => {
              const isSelf = currentStudent?.id === entry.student_id;
              return (
                <div
                  key={entry.student_id}
                  className={`p-4 flex items-center justify-between gap-3 ${
                    isSelf ? 'bg-teal-950/40' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-sm font-semibold text-slate-400">
                        #{idx + 1}
                      </span>
                      <span className="font-semibold text-slate-100 truncate">
                        {entry.display_name}
                      </span>
                      {isSelf && (
                        <span className="text-xs font-semibold text-teal-400 shrink-0">
                          You
                        </span>
                      )}
                    </div>
                    <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums">
                      {entry.attempts_count} quizzes · {entry.total_correct}/{entry.total_questions} correct
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono tabular-nums text-base font-bold text-teal-400">
                      {entry.avg_percentage}%
                    </div>
                    <div className="text-xs text-slate-400 font-mono tabular-nums">
                      Best {entry.best_percentage}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
