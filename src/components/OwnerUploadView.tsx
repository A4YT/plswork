import React, { useEffect, useState } from 'react';
import {
  Upload,
  FileDown,
  Lock,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Send,
} from 'lucide-react';
import {
  PyqPaperRecord,
  QuestionDraft,
  QuestionRecord,
  SECTION_TYPES,
  SectionType,
  SUBJECT_NAMES,
  SYLLABUS,
  getSubjectSpec,
} from '../data/syllabus';
import {
  CSV_TEMPLATE_CONTENT,
  JSON_TEMPLATE_CONTENT,
  parseStructuredQuestionText,
  parseUploadedQuestionFile,
} from '../utils/questionFileParser';
import {
  deletePyqPaper,
  deleteQuestionById,
  fetchOwnerStatus,
  fetchPyqPapers,
  fetchQuestions,
  hasMalayalamChars,
  publishQuestionsBulk,
  setupOwnerPasscode,
  unlockOwnerAccess,
  uploadPyqPaper,
} from '../api/client';

interface OwnerUploadViewProps {
  ownerToken: string | null;
  onOwnerTokenChange: (token: string | null) => void;
  onQuestionsChanged: () => void;
}

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob(['\uFEFF' + content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function OwnerUploadView({
  ownerToken,
  onOwnerTokenChange,
  onQuestionsChanged,
}: OwnerUploadViewProps) {
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [defaultSubject, setDefaultSubject] = useState<string>(SUBJECT_NAMES[0]);
  const [defaultChapter, setDefaultChapter] = useState<string>(SYLLABUS[0].chapters[0]);
  const [defaultSection, setDefaultSection] = useState<SectionType>('Public Exam');
  const [defaultYear, setDefaultYear] = useState<string>('2025');

  const [drafts, setDrafts] = useState<QuestionDraft[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [rawExtractedText, setRawExtractedText] = useState<string>('');
  const [showRawHelper, setShowRawHelper] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  const [bankQuestions, setBankQuestions] = useState<QuestionRecord[]>([]);
  const [bankFilterSubject, setBankFilterSubject] = useState<string>(SUBJECT_NAMES[0]);
  const [bankLoading, setBankLoading] = useState(false);

  // Downloadable PYQ Papers tab state
  const [uploadMode, setUploadMode] = useState<'mcqs' | 'papers'>('mcqs');
  const [paperTitle, setPaperTitle] = useState('');
  const [paperSubject, setPaperSubject] = useState<string>(SUBJECT_NAMES[0]);
  const [paperSection, setPaperSection] = useState<SectionType>('Public Exam');
  const [paperYear, setPaperYear] = useState('March 2025');
  const [paperFile, setPaperFile] = useState<File | null>(null);
  const [paperUploading, setPaperUploading] = useState(false);
  const [paperError, setPaperError] = useState<string | null>(null);
  const [paperNotice, setPaperNotice] = useState<string | null>(null);
  const [uploadedPapers, setUploadedPapers] = useState<PyqPaperRecord[]>([]);
  const [papersLoading, setPapersLoading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setCheckingStatus(true);
      try {
        const status = await fetchOwnerStatus(ownerToken);
        if (!active) return;
        setNeedsSetup(status.needsSetup);
        if (!status.unlocked && ownerToken) {
          onOwnerTokenChange(null);
        }
      } catch {
        // ignore transient error
      } finally {
        if (active) setCheckingStatus(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [ownerToken, onOwnerTokenChange]);

  const loadBankQuestions = async () => {
    setBankLoading(true);
    try {
      const list = await fetchQuestions({ subject: bankFilterSubject });
      setBankQuestions(list);
    } catch {
      // ignore
    } finally {
      setBankLoading(false);
    }
  };

  const loadUploadedPapers = async () => {
    setPapersLoading(true);
    try {
      const list = await fetchPyqPapers({});
      setUploadedPapers(list);
    } catch {
      // ignore
    } finally {
      setPapersLoading(false);
    }
  };

  useEffect(() => {
    if (ownerToken) {
      loadBankQuestions();
      loadUploadedPapers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownerToken, bankFilterSubject]);

  const handleSubjectChange = (nextSubject: string) => {
    setDefaultSubject(nextSubject);
    const spec = getSubjectSpec(nextSubject);
    if (spec && spec.chapters.length > 0) {
      setDefaultChapter(spec.chapters[0]);
    }
  };

  const handleOwnerAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passcodeInput.trim().length < 4) {
      setAuthError('Passcode must be at least 4 characters.');
      return;
    }
    setAuthLoading(true);
    try {
      const res = needsSetup
        ? await setupOwnerPasscode(passcodeInput.trim())
        : await unlockOwnerAccess(passcodeInput.trim());
      onOwnerTokenChange(res.ownerToken);
      setNeedsSetup(false);
      setPasscodeInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParsing(true);
    setParseError(null);
    setPublishNotice(null);
    try {
      const res = await parseUploadedQuestionFile(file, {
        subject: defaultSubject,
        chapter: defaultChapter,
        section_type: defaultSection,
        source_year: defaultYear,
      });
      setDrafts(res.drafts);
      setWarnings(res.warnings);
      setRawExtractedText(res.rawText);
      if (res.drafts.length === 0 && res.rawText) {
        setShowRawHelper(true);
      }
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Could not parse uploaded file.');
    } finally {
      setParsing(false);
      e.target.value = '';
    }
  };

  const handleReparseRawText = () => {
    const res = parseStructuredQuestionText(rawExtractedText, {
      subject: defaultSubject,
      chapter: defaultChapter,
      section_type: defaultSection,
      source_year: defaultYear,
    });
    setDrafts(res.drafts);
    setWarnings(res.warnings);
  };

  const addBlankDraft = () => {
    setDrafts((prev) => [
      ...prev,
      {
        subject: defaultSubject,
        chapter: defaultChapter,
        section_type: defaultSection,
        question_text: '',
        options: ['', '', '', ''],
        correct_index: 0,
        explanation: '',
        source_year: defaultYear,
      },
    ]);
  };

  const updateDraft = (index: number, patch: Partial<QuestionDraft>) => {
    setDrafts((prev) =>
      prev.map((d, i) => {
        if (i !== index) return d;
        const next = { ...d, ...patch };
        if (patch.subject) {
          const spec = getSubjectSpec(patch.subject);
          if (spec && !spec.chapters.includes(next.chapter)) {
            next.chapter = spec.chapters[0];
          }
        }
        return next;
      })
    );
  };

  const updateDraftOption = (qIdx: number, optIdx: number, value: string) => {
    setDrafts((prev) =>
      prev.map((d, i) => {
        if (i !== qIdx) return d;
        const nextOpts: [string, string, string, string] = [...d.options] as [
          string,
          string,
          string,
          string,
        ];
        nextOpts[optIdx] = value;
        return { ...d, options: nextOpts };
      })
    );
  };

  const removeDraft = (index: number) => {
    setDrafts((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePublishDrafts = async () => {
    if (!ownerToken || drafts.length === 0) return;
    setPublishing(true);
    setParseError(null);
    setPublishNotice(null);
    try {
      const res = await publishQuestionsBulk(drafts, ownerToken);
      setPublishNotice(
        `Published ${res.inserted} question${res.inserted === 1 ? '' : 's'} to the study bank.`
      );
      setDrafts([]);
      setWarnings([]);
      setRawExtractedText('');
      setShowRawHelper(false);
      onQuestionsChanged();
      loadBankQuestions();
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Publishing failed.');
    } finally {
      setPublishing(false);
    }
  };

  const handleDeleteExisting = async (id: string) => {
    if (!ownerToken) return;
    try {
      await deleteQuestionById(id, ownerToken);
      setBankQuestions((prev) => prev.filter((q) => q.id !== id));
      onQuestionsChanged();
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Could not delete question.');
    }
  };

  const handleUploadPaperSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerToken || !paperFile) return;
    setPaperError(null);
    setPaperNotice(null);

    if (paperTitle.trim().length < 2) {
      setPaperError('Enter a clear title for this paper.');
      return;
    }
    if (paperFile.size > 3_000_000) {
      setPaperError('Please keep PYQ files under 3 MB.');
      return;
    }

    setPaperUploading(true);
    try {
      const buffer = await paperFile.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      for (let i = 0; i < bytes.length; i += 1) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64 = btoa(binary);

      const lower = paperFile.name.toLowerCase();
      let mime = paperFile.type;
      if (!mime) {
        if (lower.endsWith('.pdf')) mime = 'application/pdf';
        else if (lower.endsWith('.docx')) {
          mime = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
        } else if (lower.endsWith('.png')) mime = 'image/png';
        else if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) mime = 'image/jpeg';
        else if (lower.endsWith('.csv')) mime = 'text/csv';
        else if (lower.endsWith('.json')) mime = 'application/json';
        else mime = 'text/plain';
      }

      const saved = await uploadPyqPaper(
        {
          title: paperTitle.trim(),
          subject: paperSubject,
          section_type: paperSection,
          exam_year: paperYear.trim() || undefined,
          file_name: paperFile.name,
          mime_type: mime,
          file_base64: base64,
        },
        ownerToken
      );

      setUploadedPapers((prev) => [saved, ...prev]);
      setPaperNotice(`Uploaded "${saved.title}" — friends can now view and download it on the PYQs page.`);
      setPaperTitle('');
      setPaperFile(null);
      onQuestionsChanged();
    } catch (err) {
      setPaperError(err instanceof Error ? err.message : 'Could not upload PYQ paper.');
    } finally {
      setPaperUploading(false);
    }
  };

  const handleDeletePaper = async (id: string) => {
    if (!ownerToken) return;
    try {
      await deletePyqPaper(id, ownerToken);
      setUploadedPapers((prev) => prev.filter((p) => p.id !== id));
      onQuestionsChanged();
    } catch (err) {
      setPaperError(err instanceof Error ? err.message : 'Could not delete paper.');
    }
  };

  if (checkingStatus) {
    return (
      <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-8 text-center text-sm text-slate-400">
        Checking owner access...
      </div>
    );
  }

  if (!ownerToken) {
    return (
      <div className="max-w-lg mx-auto bg-[#121824] border border-[#232D3F] rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#182030] border border-[#2B374D] flex items-center justify-center text-teal-400 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-100">
              {needsSetup ? 'Set Owner Passcode (First Run)' : 'Owner Question Manager'}
            </h2>
            <p className="text-sm text-slate-400">
              {needsSetup
                ? 'Choose a passcode to protect your personal question upload & PYQ bank from edits by friends.'
                : 'Enter your owner passcode to upload PDF, DOCX, CSV, or JSON question files.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleOwnerAuthSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="owner-passcode" className="block text-sm font-medium text-slate-200">
              {needsSetup ? 'Create owner passcode (min 4 chars)' : 'Owner passcode'}
            </label>
            <input
              id="owner-passcode"
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder="Enter passcode"
              className="mt-1.5 w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>

          {authError && (
            <p className="text-sm text-rose-200 bg-rose-950/60 border border-rose-500/40 rounded-xl px-3.5 py-2.5">
              {authError}
            </p>
          )}

          <button
            type="submit"
            disabled={authLoading}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 disabled:opacity-60 transition-colors duration-100"
          >
            {authLoading
              ? 'Verifying...'
              : needsSetup
                ? 'Save Passcode & Open Manager'
                : 'Unlock Question Upload'}
          </button>
        </form>
      </div>
    );
  }

  const defaultChapters = getSubjectSpec(defaultSubject)?.chapters ?? [];

  return (
    <div className="space-y-6">
      {/* Mode Switch: MCQ Question Bank vs Downloadable PYQ Papers */}
      <div className="flex flex-wrap items-center gap-2 p-1 bg-[#121824] border border-[#232D3F] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setUploadMode('mcqs')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors duration-100 whitespace-nowrap ${
            uploadMode === 'mcqs'
              ? 'bg-teal-500 text-slate-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Quiz & MCQ Bank
        </button>
        <button
          type="button"
          onClick={() => setUploadMode('papers')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors duration-100 whitespace-nowrap ${
            uploadMode === 'papers'
              ? 'bg-teal-500 text-slate-950 font-semibold'
              : 'text-slate-400 hover:text-slate-100'
          }`}
        >
          Downloadable PYQ Papers
        </button>
      </div>

      {uploadMode === 'papers' && (
        <div className="space-y-6">
          <section className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-7 space-y-5">
            <div>
              <h2 className="text-xl font-semibold text-slate-100">
                Upload PYQ Paper for Friends
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Upload PDF, Word (.docx), or image question papers (max 3 MB). Friends can view and download them directly on the PYQs page.
              </p>
            </div>

            <form onSubmit={handleUploadPaperSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="pyq-title" className="block text-xs font-medium text-slate-400 mb-1">
                    Paper Title
                  </label>
                  <input
                    id="pyq-title"
                    type="text"
                    value={paperTitle}
                    onChange={(e) => setPaperTitle(e.target.value)}
                    placeholder="Accountancy March 2024 Question Paper"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
                  />
                </div>

                <div>
                  <label htmlFor="pyq-subj" className="block text-xs font-medium text-slate-400 mb-1">
                    Subject
                  </label>
                  <select
                    id="pyq-subj"
                    value={paperSubject}
                    onChange={(e) => setPaperSubject(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100"
                  >
                    {SUBJECT_NAMES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pyq-sec" className="block text-xs font-medium text-slate-400 mb-1">
                    Exam Section
                  </label>
                  <select
                    id="pyq-sec"
                    value={paperSection}
                    onChange={(e) => setPaperSection(e.target.value as SectionType)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100"
                  >
                    {SECTION_TYPES.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label htmlFor="pyq-yr" className="block text-xs font-medium text-slate-400 mb-1">
                    Exam Year / Term
                  </label>
                  <input
                    id="pyq-yr"
                    type="text"
                    value={paperYear}
                    onChange={(e) => setPaperYear(e.target.value)}
                    placeholder="March 2024"
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100"
                  />
                </div>

                <label className="sm:col-span-2 min-h-[44px] px-4 py-2 rounded-xl border-2 border-dashed border-teal-500/40 bg-teal-950/20 hover:bg-teal-950/40 cursor-pointer transition-colors duration-100 flex items-center justify-center gap-2 text-sm font-medium text-teal-300 truncate">
                  <Upload className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {paperFile ? paperFile.name : 'Select PDF, DOCX, PNG, or JPG file'}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.docx,.png,.jpg,.jpeg,.txt,.csv,.json"
                    onChange={(e) => setPaperFile(e.target.files?.[0] ?? null)}
                    className="sr-only"
                  />
                </label>
              </div>

              {paperError && (
                <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200">
                  {paperError}
                </div>
              )}

              {paperNotice && (
                <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>{paperNotice}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={paperUploading || !paperFile}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 disabled:opacity-50 transition-colors duration-100 flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                <span>{paperUploading ? 'Uploading...' : 'Publish PYQ Paper'}</span>
              </button>
            </form>
          </section>

          <section className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-7 space-y-4">
            <h3 className="text-lg font-semibold text-slate-100">
              Published PYQ Papers ({uploadedPapers.length})
            </h3>
            {papersLoading ? (
              <p className="text-sm text-slate-400">Loading papers...</p>
            ) : uploadedPapers.length === 0 ? (
              <p className="text-sm text-slate-400">No PYQ files uploaded yet.</p>
            ) : (
              <div className="divide-y divide-[#232D3F]">
                {uploadedPapers.map((p) => (
                  <div key={p.id} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-400">
                        <span className="text-teal-400">{p.subject}</span> ·{' '}
                        <span className="text-amber-400">{p.section_type}</span>
                        {p.exam_year ? ` · ${p.exam_year}` : ''}
                      </div>
                      <div className="mt-0.5 text-sm font-medium text-slate-100 truncate">
                        {p.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePaper(p.id)}
                      aria-label={`Delete ${p.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/60 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {uploadMode === 'mcqs' && (
        <>
      {/* Step 1: Upload & Templates */}
      <section className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-100">
              Upload PYQs & Quiz Questions
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Upload a PDF, DOCX, CSV, or JSON file. Every extracted question opens in the review list below before publishing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                downloadTextFile('questions-template.csv', CSV_TEMPLATE_CONTENT, 'text/csv')
              }
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-200 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4 text-teal-400" />
              <span>CSV Template</span>
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  'questions-template.json',
                  JSON_TEMPLATE_CONTENT,
                  'application/json'
                )
              }
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-200 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4 text-teal-400" />
              <span>JSON Template</span>
            </button>
          </div>
        </div>

        {/* Batch Defaults */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Default Subject (when omitted in file)
            </label>
            <select
              value={defaultSubject}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100"
            >
              {SUBJECT_NAMES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Default Chapter
            </label>
            <select
              value={defaultChapter}
              onChange={(e) => setDefaultChapter(e.target.value)}
              className={`w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 ${
                hasMalayalamChars(defaultChapter) ? 'malayalam-text' : ''
              }`}
            >
              {defaultChapters.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Default Exam Section
            </label>
            <select
              value={defaultSection}
              onChange={(e) => setDefaultSection(e.target.value as SectionType)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100"
            >
              {SECTION_TYPES.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Paper Label / Year (optional)
            </label>
            <input
              type="text"
              value={defaultYear}
              onChange={(e) => setDefaultYear(e.target.value)}
              placeholder="e.g. HSE March 2025"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* File Picker & Add Manual Row */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <label className="flex-1 min-h-[56px] px-5 py-3 rounded-xl border-2 border-dashed border-teal-500/40 bg-teal-950/20 hover:bg-teal-950/40 cursor-pointer transition-colors duration-100 flex items-center justify-center gap-2.5 text-sm font-medium text-teal-300">
            <Upload className="w-4 h-4 shrink-0" />
            <span>
              {parsing ? 'Reading file...' : 'Choose PDF, DOCX, CSV, or JSON file'}
            </span>
            <input
              type="file"
              accept=".pdf,.docx,.csv,.json"
              onChange={handleFileSelected}
              className="sr-only"
            />
          </label>

          <button
            type="button"
            onClick={addBlankDraft}
            className="min-h-[56px] px-4 py-3 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Question Manually</span>
          </button>
        </div>

        {/* Documented Format Guide */}
        <details className="rounded-xl border border-[#232D3F] bg-[#0B0F17] px-4 py-3 text-sm text-slate-300">
          <summary className="cursor-pointer font-medium text-slate-100">
            Supported PDF / DOCX / CSV format guide
          </summary>
          <div className="mt-3 space-y-2 text-xs sm:text-sm leading-relaxed">
            <p>
              <strong className="text-slate-100">PDF or Word (.docx):</strong> Format numbered questions as:
            </p>
            <pre className="p-3 rounded-lg bg-[#121824] border border-[#232D3F] font-mono text-xs text-slate-200 overflow-x-auto">
{`1. Which account is prepared on dissolution of a firm?
A) Realisation Account
B) Revaluation Account
C) Trading Account
D) Appropriation Account
Answer: A
Explanation: Realisation Account records asset sales and liability settlement on dissolution.`}
            </pre>
            <p>
              <strong className="text-slate-100">CSV / JSON:</strong> Download the templates above for exact column names (UTF-8 Malayalam text supported).
            </p>
          </div>
        </details>

        {parseError && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200">
            {parseError}
          </div>
        )}

        {publishNotice && (
          <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-sm text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{publishNotice}</span>
          </div>
        )}
      </section>

      {/* Step 2: Review & Edit Drafts Before Publishing */}
      {(drafts.length > 0 || rawExtractedText) && (
        <section className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#232D3F]">
            <div>
              <h3 className="text-lg font-semibold text-slate-100">
                Review Before Publishing ({drafts.length} draft{drafts.length === 1 ? '' : 's'})
              </h3>
              <p className="text-sm text-slate-400">
                Verify chapter tags, correct answers, and explanations before saving to the study bank.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {rawExtractedText && (
                <button
                  type="button"
                  onClick={() => setShowRawHelper((v) => !v)}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-200 hover:bg-[#1E293B] flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4" />
                  <span>{showRawHelper ? 'Hide Extracted Text' : 'Inspect Extracted Text'}</span>
                </button>
              )}

              {drafts.length > 0 && (
                <button
                  type="button"
                  disabled={publishing}
                  onClick={handlePublishDrafts}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 disabled:opacity-60 transition-colors duration-100 flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {publishing
                      ? 'Publishing...'
                      : `Publish ${drafts.length} Question${drafts.length === 1 ? '' : 's'}`}
                  </span>
                </button>
              )}
            </div>
          </div>

          {warnings.length > 0 && (
            <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 text-sm text-amber-200 space-y-1">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Review Notes</span>
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-xs sm:text-sm">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {showRawHelper && rawExtractedText && (
            <div className="p-4 rounded-xl border border-[#232D3F] bg-[#0B0F17] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">
                  Extracted File Text (editable — adjust formatting and re-parse if needed)
                </span>
                <button
                  type="button"
                  onClick={handleReparseRawText}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 text-slate-950 text-xs font-semibold hover:bg-white"
                >
                  Re-parse Text into Drafts
                </button>
              </div>
              <textarea
                rows={8}
                value={rawExtractedText}
                onChange={(e) => setRawExtractedText(e.target.value)}
                className="w-full p-3 rounded-xl border border-[#2B374D] bg-[#121824] font-mono text-xs text-slate-200"
              />
            </div>
          )}

          <div className="space-y-4">
            {drafts.map((draft, idx) => {
              const draftChapters = getSubjectSpec(draft.subject)?.chapters ?? [];
              return (
                <div
                  key={idx}
                  className="p-4 sm:p-5 rounded-xl border border-[#232D3F] bg-[#0B0F17] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      Draft #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeDraft(idx)}
                      aria-label={`Remove draft ${idx + 1}`}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-950/60 flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <select
                      value={draft.subject}
                      onChange={(e) => updateDraft(idx, { subject: e.target.value })}
                      className="min-h-[42px] px-3 py-1.5 rounded-lg border border-[#2B374D] bg-[#121824] text-sm text-slate-100"
                    >
                      {SUBJECT_NAMES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <select
                      value={draft.chapter}
                      onChange={(e) => updateDraft(idx, { chapter: e.target.value })}
                      className="min-h-[42px] px-3 py-1.5 rounded-lg border border-[#2B374D] bg-[#121824] text-sm text-slate-100 sm:col-span-2"
                    >
                      {draftChapters.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    <select
                      value={draft.section_type}
                      onChange={(e) =>
                        updateDraft(idx, { section_type: e.target.value as SectionType })
                      }
                      className="min-h-[42px] px-3 py-1.5 rounded-lg border border-[#2B374D] bg-[#121824] text-sm text-slate-100"
                    >
                      {SECTION_TYPES.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec}
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    value={draft.question_text}
                    onChange={(e) => updateDraft(idx, { question_text: e.target.value })}
                    placeholder="Question text..."
                    className={`w-full px-3 py-2 rounded-lg border border-[#2B374D] bg-[#121824] text-sm text-slate-100 ${
                      hasMalayalamChars(draft.question_text) ? 'malayalam-text' : ''
                    }`}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['A', 'B', 'C', 'D'] as const).map((letter, oIdx) => (
                      <div key={letter} className="flex items-center gap-2">
                        <input
                          type="radio"
                          name={`draft-correct-${idx}`}
                          checked={draft.correct_index === oIdx}
                          onChange={() => updateDraft(idx, { correct_index: oIdx })}
                          aria-label={`Mark option ${letter} as correct`}
                          className="w-4 h-4 accent-teal-400 shrink-0"
                        />
                        <span className="font-mono text-xs text-slate-400 shrink-0">
                          {letter}.
                        </span>
                        <input
                          type="text"
                          value={draft.options[oIdx]}
                          onChange={(e) => updateDraftOption(idx, oIdx, e.target.value)}
                          placeholder={`Option ${letter}`}
                          className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-lg border border-[#2B374D] bg-[#121824] text-sm text-slate-100"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    <input
                      type="text"
                      value={draft.explanation}
                      onChange={(e) => updateDraft(idx, { explanation: e.target.value })}
                      placeholder="Answer explanation..."
                      className="sm:col-span-3 min-h-[40px] px-3 py-1.5 rounded-lg border border-[#2B374D] bg-[#121824] text-sm text-slate-100"
                    />
                    <input
                      type="text"
                      value={draft.source_year ?? ''}
                      onChange={(e) => updateDraft(idx, { source_year: e.target.value })}
                      placeholder="Source / Year"
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#2B374D] bg-[#121824] text-sm text-slate-100"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Saved Question Bank Manager */}
      <section className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-100">
              Saved Question Bank
            </h3>
            <p className="text-sm text-slate-400">
              Manage published questions by subject.
            </p>
          </div>
          <select
            value={bankFilterSubject}
            onChange={(e) => setBankFilterSubject(e.target.value)}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100"
          >
            {SUBJECT_NAMES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {bankLoading ? (
          <p className="text-sm text-slate-400 py-4">Loading questions...</p>
        ) : bankQuestions.length === 0 ? (
          <p className="text-sm text-slate-400 py-4">
            No questions saved for {bankFilterSubject} yet.
          </p>
        ) : (
          <div className="divide-y divide-[#232D3F]">
            {bankQuestions.map((q) => (
              <div
                key={q.id}
                className="py-3.5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">
                    <span className="text-amber-400">{q.section_type}</span> ·{' '}
                    <span className={hasMalayalamChars(q.chapter) ? 'malayalam-text' : ''}>
                      {q.chapter}
                    </span>
                    {q.source_year ? ` · ${q.source_year}` : ''}
                  </div>
                  <p
                    className={`mt-1 text-sm font-medium text-slate-100 ${
                      hasMalayalamChars(q.question_text) ? 'malayalam-text' : ''
                    }`}
                  >
                    {q.question_text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteExisting(q.id)}
                  aria-label="Delete question"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/60 transition-colors duration-100 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
        </>
      )}
    </div>
  );
}
