import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  Search,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  PyqPaperRecord,
  QuestionRecord,
  SECTION_TYPES,
  SUBJECT_NAMES,
} from '../data/syllabus';
import {
  fetchPyqPapers,
  fetchQuestions,
  getPyqPaperDownloadUrl,
  getPyqPaperViewUrl,
} from '../api/client';

interface PyqLibraryViewProps {
  onOpenUpload: () => void;
  refreshSignal: number;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isPreviewableMime(mime: string): boolean {
  return (
    mime === 'application/pdf' ||
    mime === 'image/png' ||
    mime === 'image/jpeg' ||
    mime === 'text/plain'
  );
}

function downloadStudySheet(subject: string, section: string, questions: QuestionRecord[]) {
  const letters = ['A', 'B', 'C', 'D'];
  const lines: string[] = [
    `Plus Two Desk — ${subject === 'All' ? 'All Subjects' : subject} (${section === 'All' ? 'All Sections' : section})`,
    `Generated: ${new Date().toLocaleDateString()}`,
    '',
  ];

  questions.forEach((q, idx) => {
    lines.push(`${idx + 1}. [${q.subject} · ${q.chapter} · ${q.section_type}${q.source_year ? ` · ${q.source_year}` : ''}]`);
    lines.push(q.question_text);
    q.options.forEach((opt, oIdx) => {
      lines.push(`   ${letters[oIdx]}) ${opt}`);
    });
    lines.push(`   Answer: ${letters[q.correct_index]} — ${q.explanation}`);
    lines.push('');
  });

  const blob = new Blob(['\uFEFF' + lines.join('\n')], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  const slug = `${subject}-${section}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  a.download = `plustwo-pyq-${slug}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function PyqLibraryView({
  onOpenUpload,
  refreshSignal,
}: PyqLibraryViewProps) {
  const [subject, setSubject] = useState<string>('All');
  const [sectionType, setSectionType] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [papers, setPapers] = useState<PyqPaperRecord[]>([]);
  const [bankQuestions, setBankQuestions] = useState<QuestionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewPaper, setPreviewPaper] = useState<PyqPaperRecord | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [paperList, qList] = await Promise.all([
          fetchPyqPapers({ subject, section_type: sectionType }),
          fetchQuestions({ subject, section_type: sectionType }),
        ]);
        if (!active) return;
        setPapers(paperList);
        setBankQuestions(qList);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Could not load PYQ papers.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [subject, sectionType, refreshSignal]);

  const filteredPapers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return papers;
    return papers.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subject.toLowerCase().includes(q) ||
        (p.exam_year ?? '').toLowerCase().includes(q) ||
        p.file_name.toLowerCase().includes(q)
    );
  }, [papers, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Header & Filters */}
      <section className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-100">
              PYQ Question Papers & Revision Sheets
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              View or download uploaded exam papers and export saved PYQs for offline study.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenUpload}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#182030] border border-[#2B374D] text-sm font-medium text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <UploadCloud className="w-4 h-4 text-teal-400" />
            <span>Upload Paper (Owner)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="pyq-subject" className="sr-only">
              Filter by subject
            </label>
            <select
              id="pyq-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 focus:outline-none focus:border-teal-400"
            >
              <option value="All">All Subjects</option>
              {SUBJECT_NAMES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="pyq-section" className="sr-only">
              Filter by exam section
            </label>
            <select
              id="pyq-section"
              value={sectionType}
              onChange={(e) => setSectionType(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 focus:outline-none focus:border-teal-400"
            >
              <option value="All">All Exam Sections</option>
              {SECTION_TYPES.map((sec) => (
                <option key={sec} value={sec}>
                  {sec}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search paper title or year..."
              className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl border border-[#2B374D] bg-[#0B0F17] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
            />
          </div>
        </div>
      </section>

      {error && (
        <div className="bg-rose-950/60 border border-rose-500/40 rounded-2xl p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Uploaded PYQ Papers List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-100">
            Uploaded Papers
          </h2>
          <span className="font-mono tabular-nums text-xs text-slate-400">
            {filteredPapers.length} {filteredPapers.length === 1 ? 'file' : 'files'}
          </span>
        </div>

        {loading ? (
          <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-8 text-center text-sm text-slate-400">
            Loading PYQ papers...
          </div>
        ) : filteredPapers.length === 0 ? (
          <div className="bg-[#121824] border border-[#232D3F] rounded-2xl p-8 text-center">
            <FileText className="w-8 h-8 text-slate-500 mx-auto" />
            <h3 className="mt-3 text-base font-semibold text-slate-100">
              No uploaded PDF or document papers match yet
            </h3>
            <p className="mt-1 text-sm text-slate-400 max-w-md mx-auto">
              The owner can upload past exam PDFs or Word papers in Upload Bank so everyone can view and download them here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredPapers.map((paper) => {
              const canPreview = isPreviewableMime(paper.mime_type);
              return (
                <article
                  key={paper.id}
                  className="bg-[#121824] border border-[#232D3F] rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="text-teal-400 font-medium">{paper.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-400">{paper.section_type}</span>
                      {paper.exam_year && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{paper.exam_year}</span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-100">
                      {paper.title}
                    </h3>
                    <div className="mt-1 text-xs text-slate-400 font-mono tabular-nums truncate">
                      {paper.file_name} · {formatBytes(paper.file_size)}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {canPreview && (
                      <button
                        type="button"
                        onClick={() => setPreviewPaper(paper)}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-100 hover:bg-[#1E293B] transition-colors duration-100 flex items-center gap-2 whitespace-nowrap"
                      >
                        <Eye className="w-4 h-4 text-teal-400" />
                        <span>View</span>
                      </button>
                    )}
                    <a
                      href={getPyqPaperDownloadUrl(paper.id)}
                      download={paper.file_name}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-sm font-semibold hover:bg-teal-400 transition-colors duration-100 flex items-center gap-2 whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Downloadable Revision Sheet from Saved Question Bank */}
      <section className="bg-[#121824] border border-[#232D3F] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            Offline Question Bank Sheet
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Download all{' '}
            <span className="font-mono tabular-nums text-slate-200">
              {bankQuestions.length}
            </span>{' '}
            saved questions with answers and explanations for this filter as a lightweight text sheet.
          </p>
        </div>
        <button
          type="button"
          disabled={bankQuestions.length === 0}
          onClick={() => downloadStudySheet(subject, sectionType, bankQuestions)}
          className="min-h-[44px] px-4 py-2 rounded-xl border border-[#2B374D] bg-[#182030] text-sm font-medium text-slate-100 hover:bg-[#1E293B] disabled:opacity-40 transition-colors duration-100 flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-teal-400" />
          <span>Download Study Sheet ({bankQuestions.length} Qs)</span>
        </button>
      </section>

      {/* Inline Paper Viewer Modal (Zero external popup) */}
      {previewPaper && (
        <div
          className="fixed inset-0 z-50 bg-black/80 p-2 sm:p-6 flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={`Viewing ${previewPaper.title}`}
        >
          <div className="bg-[#121824] border border-[#232D3F] rounded-2xl flex-1 flex flex-col overflow-hidden max-w-5xl w-full mx-auto">
            <div className="px-4 py-3 border-b border-[#232D3F] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-semibold text-slate-100 truncate">
                  {previewPaper.title}
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {previewPaper.subject} · {previewPaper.section_type}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={getPyqPaperDownloadUrl(previewPaper.id)}
                  download={previewPaper.file_name}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-teal-500 text-slate-950 text-xs sm:text-sm font-semibold hover:bg-teal-400 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewPaper(null)}
                  aria-label="Close paper viewer"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-100 hover:bg-[#182030]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-[#0B0F17] overflow-auto flex items-center justify-center">
              {previewPaper.mime_type.startsWith('image/') ? (
                <img
                  src={getPyqPaperViewUrl(previewPaper.id)}
                  alt={previewPaper.title}
                  className="max-w-full max-h-full object-contain p-2"
                />
              ) : (
                <iframe
                  title={previewPaper.title}
                  src={getPyqPaperViewUrl(previewPaper.id)}
                  className="w-full h-full min-h-[65vh] border-0 bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
