import React, { useState } from 'react';
import { UserCheck, X, AlertCircle } from 'lucide-react';
import { DuplicateNameError, loginWithName } from '../api/client';
import { StudentRecord } from '../data/syllabus';

interface NameLoginModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (student: StudentRecord, token: string) => void;
  promptReason?: string;
}

export function NameLoginModal({
  open,
  onClose,
  onAuthenticated,
  promptReason,
}: NameLoginModalProps) {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duplicateInfo, setDuplicateInfo] = useState<DuplicateNameError | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setDuplicateInfo(null);
    if (name.trim().length < 2) {
      setErrorMsg('Enter at least 2 characters for your name.');
      return;
    }

    setLoading(true);
    try {
      const res = await loginWithName(name.trim(), 'default');
      onAuthenticated(res.student, res.token);
      setName('');
      onClose();
    } catch (err) {
      const typed = err as Error & { status?: number; payload?: DuplicateNameError };
      if (typed.status === 409 && typed.payload?.duplicate) {
        setDuplicateInfo(typed.payload);
      } else {
        setErrorMsg(typed.message || 'Could not sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  const resolveDuplicate = async (mode: 'claim' | 'suffix') => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await loginWithName(name.trim(), mode);
      onAuthenticated(res.student, res.token);
      setName('');
      setDuplicateInfo(null);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not complete sign in.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-dialog-title"
    >
      <div className="w-full sm:max-w-md bg-[#121824] rounded-t-2xl sm:rounded-2xl border border-[#232D3F] p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="login-dialog-title"
              className="text-xl font-semibold text-slate-100 tracking-tight"
            >
              Sign in with your name
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {promptReason ||
                'No password or email needed. Your name appears on the friends leaderboard.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-[#182030] transition-colors duration-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="student-name-input" className="block text-sm font-medium text-slate-200">
              Your name or nickname
            </label>
            <input
              id="student-name-input"
              type="text"
              autoFocus
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setDuplicateInfo(null);
                setErrorMsg(null);
              }}
              placeholder="Enter your name"
              className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {duplicateInfo && (
            <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-3">
              <p className="text-sm font-medium text-amber-200">
                “{duplicateInfo.existingName}” is already on the leaderboard.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => resolveDuplicate('claim')}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#182030] border border-amber-500/40 text-sm font-medium text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 text-left"
                >
                  Continue as {duplicateInfo.existingName} (that’s me)
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => resolveDuplicate('suffix')}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 transition-colors duration-100 text-left"
                >
                  Join as {duplicateInfo.suggestedName} instead
                </button>
              </div>
            </div>
          )}

          {!duplicateInfo && (
            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 disabled:opacity-60 transition-colors duration-100 flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              <span>{loading ? 'Joining...' : 'Continue to Study'}</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
