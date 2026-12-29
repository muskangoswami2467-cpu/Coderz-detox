import { useMemo, useRef, useState } from 'react';
import {
  Search,
  Upload,
  Plus,
  Copy,
  Check,
  Code2,
  Trash2,
  Download,
  FileUp,
  X,
  Loader2,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import {
  type StudyNote,
  type QuizQuestion,
} from '../data/notes';
import { ReferenceArt, BannerVoidText } from './ReferenceArt';
import { PdfLibrarySection } from './PdfLibrarySection';

interface NotesCenterProps {
  notes: StudyNote[];
  subjects: string[];
  onAddNote: (note: StudyNote) => void;
  onDeleteNote: (id: string) => void;
  onAddSubject: (name: string) => void;
  onImportNotes: (imported: StudyNote[]) => void;
  onSendCodeToEditor: (code: string, lang: 'html' | 'css' | 'javascript' | 'python' | 'java') => void;
  onToast: (msg: string) => void;
}

export function NotesCenter({
  notes,
  subjects,
  onAddNote,
  onDeleteNote,
  onAddSubject,
  onImportNotes,
  onSendCodeToEditor,
  onToast,
}: NotesCenterProps) {
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [activeNote, setActiveNote] = useState<StudyNote | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newSubject, setNewSubject] = useState('');

  // Quiz state inside reader modal
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  // AI Uploader state
  const [uploaderOpen, setUploaderOpen] = useState(false);
  const [uploadText, setUploadText] = useState('');
  const [uploadSubject, setUploadSubject] = useState('Auto-Detect');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadImageBase64, setUploadImageBase64] = useState('');
  const [uploadImageMime, setUploadImageMime] = useState('');
  const [generating, setGenerating] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      const sOk = selectedSubject === 'All' || n.subject === selectedSubject;
      const qOk =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q) ||
        n.summary.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.formulas.some((f) => f.toLowerCase().includes(q));
      return sOk && qOk;
    });
  }, [notes, query, selectedSubject]);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onToast('Note copied to clipboard');
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1500);
    } catch {
      onToast('Copy unavailable in this browser');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(notes, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gaurav-goswami-notes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onToast('Notes exported as JSON backup');
  };

  const handleImportJson = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) throw new Error('Invalid format');
        const valid: StudyNote[] = parsed
          .filter((item) => item && typeof item.title === 'string' && typeof item.subject === 'string')
          .map((item) => ({
            id: typeof item.id === 'string' ? item.id : `imp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            title: item.title,
            subject: item.subject,
            summary: typeof item.summary === 'string' ? item.summary : '',
            formulas: Array.isArray(item.formulas) ? item.formulas.map(String) : [],
            content: typeof item.content === 'string' ? item.content : '',
            codeExample: typeof item.codeExample === 'string' ? item.codeExample : undefined,
            codeLanguage: item.codeLanguage,
            quiz: Array.isArray(item.quiz) ? item.quiz : undefined,
            createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString().slice(0, 10),
            isCustom: true,
          }));
        if (valid.length === 0) throw new Error('No valid notes found');
        onImportNotes(valid);
        onToast(`Imported ${valid.length} notes`);
      } catch {
        onToast('Invalid JSON backup file');
      }
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    setUploadError('');
    setUploadFileName(file.name);

    if (file.type.startsWith('image/')) {
      if (file.size > 3.8 * 1024 * 1024) {
        setUploadError('Please choose an image smaller than 3.8 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        setUploadImageBase64(comma !== -1 ? result.slice(comma + 1) : '');
        setUploadImageMime(file.type || 'image/jpeg');
      };
      reader.readAsDataURL(file);
    } else {
      setUploadImageBase64('');
      setUploadImageMime('');
      const reader = new FileReader();
      reader.onload = () => {
        setUploadText(String(reader.result || '').slice(0, 28000));
      };
      reader.readAsText(file);
    }
  };

  const handleGenerateAiNotes = async () => {
    if (!uploadText.trim() && !uploadImageBase64) {
      setUploadError('Upload a file/image or paste text first.');
      return;
    }
    setGenerating(true);
    setUploadError('');
    try {
      const res = await fetch('/api/ai-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: uploadText,
          subject: uploadSubject,
          fileName: uploadFileName,
          imageBase64: uploadImageBase64,
          imageMime: uploadImageMime,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUploadError(data.error || 'Could not generate AI notes.');
        return;
      }

      const rawLang = typeof data.codeLanguage === 'string' ? data.codeLanguage.toLowerCase() : '';
      const validLang =
        rawLang === 'html' ||
        rawLang === 'css' ||
        rawLang === 'javascript' ||
        rawLang === 'python' ||
        rawLang === 'java'
          ? rawLang
          : undefined;

      const quiz: QuizQuestion[] = Array.isArray(data.quiz)
        ? data.quiz.slice(0, 5).map((q: Record<string, unknown>) => ({
            question: String(q.question ?? ''),
            options: Array.isArray(q.options) ? q.options.map(String) : [],
            answerIndex: typeof q.answerIndex === 'number' ? q.answerIndex : 0,
            explanation: String(q.explanation ?? ''),
          }))
        : [];

      const created: StudyNote = {
        id: `ai-note-${Date.now()}`,
        title: String(data.title || uploadFileName || 'Generated Study Notes'),
        subject: String(data.subject || (uploadSubject !== 'Auto-Detect' ? uploadSubject : 'General')),
        summary: String(data.summary || ''),
        formulas: Array.isArray(data.formulas) ? data.formulas.map(String) : [],
        content: String(data.content || ''),
        codeExample: typeof data.codeExample === 'string' && data.codeExample.trim() ? data.codeExample : undefined,
        codeLanguage: validLang,
        quiz,
        createdAt: new Date().toISOString().slice(0, 10),
        isCustom: true,
      };

      onAddNote(created);
      if (!subjects.includes(created.subject)) {
        onAddSubject(created.subject);
      }
      setSelectedSubject(created.subject);
      setActiveNote(created);
      setQuizAnswers({});
      setUploadText('');
      setUploadFileName('');
      setUploadImageBase64('');
      setUploadImageMime('');
      setUploaderOpen(false);
      onToast(`AI notes saved under ${created.subject}`);
    } catch {
      setUploadError('Could not connect to AI Notes service. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section className="max-w-[1380px] mx-auto px-4 md:px-8 py-6 md:py-10 space-y-8">
      {/* Banner Header using crisp high-res Duo artwork */}
      <div className="relative grid grid-cols-1 lg:grid-cols-12 items-stretch border border-white/15 bg-[#070709] overflow-hidden min-h-[220px]">
        <div className="relative z-10 lg:col-span-7 flex flex-col justify-center p-6 md:p-10">
          <div className="text-xs text-[#ff3b4a] font-semibold tracking-[0.16em] uppercase mb-2">
            Study Hub · {notes.length} Notes · {subjects.length} Subjects
          </div>
          <h1 className="font-display text-2xl sm:text-4xl font-black uppercase tracking-wider chrome-text mb-3">
            Notes Center & AI Upload
          </h1>
          <p className="text-sm text-[#b8bbc7] max-w-xl mb-5">
            Structured notes, formulas, syntax, and runnable examples for Python, Java, HTML, CSS, Class 11 Physics, and Class 11 Chemistry—plus AI note & quiz generation from files or photos.
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setUploaderOpen((v) => !v)}
              className="btn-ref-crimson px-4 py-2 text-xs whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI Upload Notes
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="btn-ref-bar px-4 py-2 text-xs whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="btn-ref-bar px-4 py-2 text-xs whitespace-nowrap"
            >
              <FileUp className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <input
              ref={importInputRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                handleImportJson(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        </div>

        <div className="relative lg:col-span-5 min-h-[200px] lg:min-h-full bg-black overflow-hidden">
          <ReferenceArt panel="duo" />
          <BannerVoidText
            side="left"
            eyebrow="Notes Center"
            phrases={['Python & Java', 'Physics 11', 'Chemistry 11', 'AI Quizzes']}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070709] via-black/30 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070709] via-transparent to-transparent lg:hidden" />
        </div>
      </div>

      {/* Collapsible AI Notes Uploader */}
      {uploaderOpen && (
        <div className="border border-[#ff1f2d]/60 bg-[#0d0d13] p-5 md:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-widest text-white">
                AI Notes & 5-Quiz Generator
              </h2>
              <p className="text-xs text-[#a2a6b2] mt-0.5">
                Upload .txt, .md, .py, .java, .html, .css, or JPG/PNG images, or paste raw study text.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setUploaderOpen(false)}
              className="p-1.5 text-[#9a9ea9] hover:text-white"
              aria-label="Close uploader"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-[#c7cad3]">Subject / Course</label>
              <select
                value={uploadSubject}
                onChange={(e) => setUploadSubject(e.target.value)}
                className="w-full border border-white/20 bg-[#07070a] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#ff1f2d]"
              >
                <option value="Auto-Detect">Auto-Detect Subject</option>
                {subjects.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full border border-dashed border-white/30 bg-[#07070a] px-4 py-6 text-center hover:border-[#ff1f2d] transition-colors flex flex-col items-center gap-2"
              >
                <Upload className="w-5 h-5 text-[#ff3b4a]" />
                <span className="text-xs font-semibold text-white">
                  {uploadFileName ? `Selected: ${uploadFileName}` : 'Choose File or Image (.txt, .md, .py, .java, .html, .css, .jpg, .png)'}
                </span>
                {uploadImageBase64 && (
                  <span className="text-[11px] text-[#4dffb8]">Image ready for AI extraction</span>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.py,.java,.html,.css,image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => {
                  handleFileUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>

            <div className="flex flex-col">
              <label className="block text-xs font-semibold text-[#c7cad3] mb-2">
                Or Paste Study Text / Code
              </label>
              <textarea
                value={uploadText}
                onChange={(e) => setUploadText(e.target.value)}
                placeholder="Paste chapter notes, formulas, or source code here..."
                className="flex-1 min-h-[140px] w-full resize-none border border-white/20 bg-[#07070a] p-3 text-xs font-mono-code text-white placeholder:text-[#666a75] focus:outline-none focus:border-[#ff1f2d]"
              />
            </div>
          </div>

          {uploadError && (
            <div className="border border-red-500/60 bg-red-950/40 px-3 py-2 text-xs text-[#ff8e96]">
              {uploadError}
            </div>
          )}

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerateAiNotes()}
              className="btn-ref-crimson px-5 py-2.5 text-xs disabled:opacity-50"
            >
              {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {generating ? 'Generating Notes & Quiz...' : 'Generate Notes + 5 Quiz'}
            </button>
          </div>
        </div>
      )}

      {/* Search + Custom Subject Creator */}
      <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8c909d] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes, formulas, syntax..."
            className="w-full border border-white/20 bg-[#0c0c12] pl-9 pr-3 py-2 text-sm text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
          />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = newSubject.trim();
            if (!clean) return;
            onAddSubject(clean);
            setSelectedSubject(clean);
            setNewSubject('');
            onToast(`Added subject "${clean}"`);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            placeholder="New subject name..."
            className="border border-white/20 bg-[#0c0c12] px-3 py-2 text-xs text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
          />
          <button type="submit" className="btn-ref-bar px-3 py-2 text-xs whitespace-nowrap">
            <Plus className="w-3.5 h-3.5" />
            Add Subject
          </button>
        </form>
      </div>

      {/* Subject Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {['All', ...subjects].map((sub) => {
          const active = selectedSubject === sub;
          return (
            <button
              key={sub}
              type="button"
              onClick={() => setSelectedSubject(sub)}
              className={`px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider whitespace-nowrap border transition-colors ${
                active
                  ? 'bg-[#e0111f] border-[#ff3341] text-white'
                  : 'bg-[#0d0d12] border-white/15 text-[#c2c5cf] hover:border-white/50 hover:text-white'
              }`}
            >
              {sub}
            </button>
          );
        })}
      </div>

      {/* Notes Grid */}
      {filteredNotes.length === 0 ? (
        <div className="border border-white/15 bg-[#0b0b0f] p-10 text-center">
          <p className="text-sm text-[#a6aab5]">No notes matched your filter. Try clearing the search or upload new material with AI.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNotes.map((note) => (
            <article
              key={note.id}
              className="border border-white/15 bg-[#0c0c12] flex flex-col justify-between overflow-hidden hover:border-[#ff1f2d]/70 transition-colors"
            >
              <div className="p-5 space-y-3">
                <div className="text-[11px] text-[#ff4452] font-semibold tracking-wider uppercase">
                  {note.subject}
                  {note.quiz && note.quiz.length > 0 ? ` · ${note.quiz.length} Quiz Qs` : ''}
                </div>
                <h3 className="font-display text-base font-bold text-white leading-snug">
                  {note.title}
                </h3>
                <p className="text-xs text-[#a8abb6] leading-relaxed">{note.summary}</p>
                {note.formulas.length > 0 && (
                  <div className="bg-[#07070a] border border-white/10 p-2.5 font-mono-code text-[11px] text-[#4dffb8] truncate">
                    {note.formulas[0]}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-white/10 bg-[#09090d]">
                <button
                  type="button"
                  onClick={() => {
                    setActiveNote(note);
                    setQuizAnswers({});
                  }}
                  className="btn-ref-bar px-3 py-1.5 text-[11px]"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Read Note
                </button>
                <div className="flex items-center gap-1.5">
                  {note.codeExample && note.codeLanguage && (
                    <button
                      type="button"
                      onClick={() => onSendCodeToEditor(note.codeExample!, note.codeLanguage!)}
                      title="Send code example to Playground"
                      className="p-2 border border-white/15 text-[#4cc9f0] hover:border-[#4cc9f0] transition-colors"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy(`${note.title}\n\n${note.content}\n\nFormulas:\n${note.formulas.join('\n')}`, note.id)}
                    aria-label="Copy note"
                    className="p-2 border border-white/15 text-[#c2c5cf] hover:text-white transition-colors"
                  >
                    {copiedId === note.id ? <Check className="w-3.5 h-3.5 text-[#4dffb8]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  {note.isCustom && (
                    <button
                      type="button"
                      onClick={() => onDeleteNote(note.id)}
                      aria-label="Delete custom note"
                      className="p-2 border border-white/15 text-[#ff5a67] hover:bg-[#e0111f] hover:text-white transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Reader Modal */}
      {activeNote && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveNote(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] overflow-y-auto border border-[#ff1f2d]/60 bg-[#0b0b10] shadow-[0_0_50px_rgba(224,17,31,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 flex items-start justify-between gap-4 p-5 border-b border-white/15 bg-[#0e0e14]">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-widest text-[#ff4452] mb-1">
                  {activeNote.subject} · {activeNote.createdAt}
                </div>
                <h2 className="font-display text-xl font-bold text-white">{activeNote.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveNote(null)}
                aria-label="Close reader"
                className="p-1.5 text-[#9a9ea9] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <p className="text-sm leading-relaxed text-[#d4d7e0] whitespace-pre-wrap">
                {activeNote.content}
              </p>

              {activeNote.formulas.length > 0 && (
                <div>
                  <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#ff4452] mb-2.5">
                    Key Formulas & Syntax
                  </h3>
                  <div className="space-y-2">
                    {activeNote.formulas.map((formula, idx) => (
                      <div
                        key={idx}
                        className="border border-white/12 bg-[#07070a] px-3.5 py-2.5 font-mono-code text-xs text-[#4dffb8]"
                      >
                        {formula}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeNote.codeExample && activeNote.codeLanguage && (
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#4cc9f0]">
                      Example ({activeNote.codeLanguage.toUpperCase()})
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        onSendCodeToEditor(activeNote.codeExample!, activeNote.codeLanguage!);
                        setActiveNote(null);
                      }}
                      className="btn-ref-crimson px-3 py-1.5 text-[11px]"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      Send to Editor
                    </button>
                  </div>
                  <pre className="border border-white/15 bg-[#060608] p-4 overflow-x-auto font-mono-code text-xs text-[#f0f2f7]">
                    <code>{activeNote.codeExample}</code>
                  </pre>
                </div>
              )}

              {activeNote.quiz && activeNote.quiz.length > 0 && (
                <div className="space-y-4 pt-4 border-t border-white/12">
                  <h3 className="font-display text-xs font-bold uppercase tracking-widest text-[#ffd84d]">
                    Interactive Quiz ({activeNote.quiz.length} Questions)
                  </h3>
                  {activeNote.quiz.map((q, qIdx) => {
                    const picked = quizAnswers[qIdx];
                    const answered = picked !== undefined;
                    return (
                      <div key={qIdx} className="border border-white/12 bg-[#08080c] p-4 space-y-2.5">
                        <p className="text-sm font-semibold text-white">
                          {qIdx + 1}. {q.question}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => {
                            const isPicked = picked === optIdx;
                            const isCorrect = q.answerIndex === optIdx;
                            let cls = 'border-white/15 bg-[#0e0e14] text-[#cfd2dc] hover:border-white/45';
                            if (answered && isCorrect) {
                              cls = 'border-[#4dffb8] bg-[#0a241a] text-[#4dffb8]';
                            } else if (answered && isPicked && !isCorrect) {
                              cls = 'border-[#ff2b3a] bg-[#2a090d] text-[#ff8e96]';
                            }
                            return (
                              <button
                                key={optIdx}
                                type="button"
                                onClick={() => setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))}
                                className={`text-left px-3 py-2 text-xs border transition-colors ${cls}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        {answered && (
                          <p className="text-xs text-[#b5b8c4] pt-1">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Owner-Only PDF Notes Library & Viewer */}
      <PdfLibrarySection subjects={subjects} onToast={onToast} />
    </section>
  );
}
