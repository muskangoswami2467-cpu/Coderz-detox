import { useEffect, useRef, useState } from 'react';
import {
  FileText,
  Lock,
  Unlock,
  Upload,
  Link2,
  Trash2,
  Eye,
  X,
  ExternalLink,
} from 'lucide-react';
import {
  loadPdfMeta,
  savePdfMeta,
  storeLocalPdfBlob,
  getLocalPdfBlob,
  deleteLocalPdfBlob,
  isSafeHttpUrl,
  hasConfiguredPin,
  saveOwnerPin,
  verifyOwnerPin,
  type PdfRecord,
} from '../utils/pdfStore';

interface PdfLibrarySectionProps {
  subjects: string[];
  onToast: (msg: string) => void;
}

export function PdfLibrarySection({ subjects, onToast }: PdfLibrarySectionProps) {
  const [pdfs, setPdfs] = useState<PdfRecord[]>(() => loadPdfMeta());
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinMode, setPinMode] = useState<'setup' | 'unlock'>(() =>
    hasConfiguredPin() ? 'unlock' : 'setup'
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Add PDF form state
  const [pdfTitle, setPdfTitle] = useState('');
  const [pdfSubject, setPdfSubject] = useState(subjects[0] || 'Python');
  const [hostedUrl, setHostedUrl] = useState('');
  const [formError, setFormError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Embedded PDF Viewer Modal
  const [viewingPdf, setViewingPdf] = useState<PdfRecord | null>(null);
  const [viewerUrl, setViewerUrl] = useState<string>('');
  const [viewerIsBlob, setViewerIsBlob] = useState(false);

  useEffect(() => {
    return () => {
      if (viewerIsBlob && viewerUrl) {
        URL.revokeObjectURL(viewerUrl);
      }
    };
  }, [viewerIsBlob, viewerUrl]);

  const openOwnerModal = () => {
    setPinMode(hasConfiguredPin() ? 'unlock' : 'setup');
    setPinInput('');
    setPinError('');
    setPinModalOpen(true);
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = pinInput.trim();
    if (clean.length < 4) {
      setPinError('Enter at least 4 characters/digits for your PIN.');
      return;
    }

    if (pinMode === 'setup') {
      await saveOwnerPin(clean);
      setOwnerUnlocked(true);
      setPinModalOpen(false);
      onToast('Owner Mode unlocked & PIN saved locally');
      return;
    }

    const ok = await verifyOwnerPin(clean);
    if (!ok) {
      setPinError('Incorrect PIN. Please try again.');
      return;
    }
    setOwnerUnlocked(true);
    setPinModalOpen(false);
    onToast('Owner Mode unlocked');
  };

  const handleUploadLocalPdf = async (file: File | undefined) => {
    if (!file) return;
    setFormError('');
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormError('Please select a valid .pdf file.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setFormError('Please keep local PDF uploads under 25 MB.');
      return;
    }

    const id = `pdf-${Date.now()}`;
    try {
      await storeLocalPdfBlob(id, file);
      const record: PdfRecord = {
        id,
        title: pdfTitle.trim() || file.name.replace(/\.pdf$/i, ''),
        subject: pdfSubject,
        sourceType: 'local',
        fileName: file.name,
        sizeBytes: file.size,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const next = [record, ...pdfs];
      setPdfs(next);
      savePdfMeta(next);
      setPdfTitle('');
      onToast('PDF saved locally in IndexedDB');
    } catch {
      setFormError('Failed to save PDF in IndexedDB.');
    }
  };

  const handleAddHostedUrl = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const raw = hostedUrl.trim();
    if (!isSafeHttpUrl(raw)) {
      setFormError('Enter a valid http:// or https:// PDF link.');
      return;
    }
    const record: PdfRecord = {
      id: `pdf-url-${Date.now()}`,
      title: pdfTitle.trim() || 'Hosted Study PDF',
      subject: pdfSubject,
      sourceType: 'url',
      url: raw,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const next = [record, ...pdfs];
    setPdfs(next);
    savePdfMeta(next);
    setPdfTitle('');
    setHostedUrl('');
    onToast('Hosted PDF link added');
  };

  const handleDeletePdf = async (record: PdfRecord) => {
    if (record.sourceType === 'local') {
      try {
        await deleteLocalPdfBlob(record.id);
      } catch {
        // ignore missing blob
      }
    }
    const next = pdfs.filter((p) => p.id !== record.id);
    setPdfs(next);
    savePdfMeta(next);
    onToast('PDF removed');
  };

  const handleOpenPdf = async (record: PdfRecord) => {
    if (viewerIsBlob && viewerUrl) {
      URL.revokeObjectURL(viewerUrl);
      setViewerUrl('');
      setViewerIsBlob(false);
    }

    if (record.sourceType === 'url' && record.url && isSafeHttpUrl(record.url)) {
      setViewerUrl(record.url);
      setViewerIsBlob(false);
      setViewingPdf(record);
      return;
    }

    try {
      const blob = await getLocalPdfBlob(record.id);
      if (!blob) {
        onToast('Local PDF file not found in browser storage.');
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      setViewerUrl(objectUrl);
      setViewerIsBlob(true);
      setViewingPdf(record);
    } catch {
      onToast('Could not load PDF from IndexedDB.');
    }
  };

  const closeViewer = () => {
    if (viewerIsBlob && viewerUrl) {
      URL.revokeObjectURL(viewerUrl);
    }
    setViewerUrl('');
    setViewerIsBlob(false);
    setViewingPdf(null);
  };

  return (
    <div className="space-y-5 pt-6 border-t border-white/12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-white">
            PDF Notes Library
          </h2>
          <p className="text-xs text-[#9ea2ae]">
            Visitors can open and read PDFs in the embedded viewer. Publishing and deleting are gated behind Owner Mode.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (ownerUnlocked) {
              setOwnerUnlocked(false);
              onToast('Owner Mode locked');
            } else {
              openOwnerModal();
            }
          }}
          className={`px-4 py-2 text-xs whitespace-nowrap shrink-0 ${
            ownerUnlocked ? 'btn-ref-crimson' : 'btn-ref-bar'
          }`}
        >
          {ownerUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          {ownerUnlocked ? 'Lock Owner Mode' : 'Owner Mode (PIN)'}
        </button>
      </div>

      {/* Owner Upload Controls */}
      {ownerUnlocked && (
        <div className="border border-[#ff1f2d]/50 bg-[#0d0d13] p-5 space-y-4">
          <div className="text-[11px] text-[#ffb3b9] leading-relaxed">
            Basic client-side gate active: A browser-stored PIN only prevents accidental edits and is not production backend authentication.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input
              type="text"
              value={pdfTitle}
              onChange={(e) => setPdfTitle(e.target.value)}
              placeholder="PDF title (e.g. Class 11 Kinematics Sheet)"
              className="border border-white/20 bg-[#07070a] px-3 py-2 text-xs text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
            />
            <select
              value={pdfSubject}
              onChange={(e) => setPdfSubject(e.target.value)}
              className="border border-white/20 bg-[#07070a] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#ff1f2d]"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-ref-bar px-4 py-2.5 text-xs justify-center"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Local PDF (IndexedDB)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                void handleUploadLocalPdf(e.target.files?.[0]);
                e.target.value = '';
              }}
            />

            <form onSubmit={handleAddHostedUrl} className="flex gap-2">
              <input
                type="url"
                value={hostedUrl}
                onChange={(e) => setHostedUrl(e.target.value)}
                placeholder="https://example.com/notes.pdf"
                className="flex-1 min-w-0 border border-white/20 bg-[#07070a] px-3 py-2 text-xs text-white placeholder:text-[#6f7380] focus:outline-none focus:border-[#ff1f2d]"
              />
              <button type="submit" className="btn-ref-crimson px-3.5 py-2 text-xs whitespace-nowrap">
                <Link2 className="w-3.5 h-3.5" />
                Add URL
              </button>
            </form>
          </div>

          {formError && (
            <p className="text-xs text-[#ff8e96]">{formError}</p>
          )}
        </div>
      )}

      {/* PDF Cards Grid */}
      {pdfs.length === 0 ? (
        <div className="border border-white/15 bg-[#0b0b0f] p-8 text-center text-xs text-[#9ea2ae]">
          No PDFs published yet. Unlock Owner Mode to upload a local PDF (stored in IndexedDB) or add a hosted PDF URL.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pdfs.map((pdf) => (
            <div
              key={pdf.id}
              className="border border-white/15 bg-[#0c0c12] p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="p-2.5 border border-[#ff1f2d]/40 bg-[#18090c] shrink-0">
                  <FileText className="w-5 h-5 text-[#ff3b4a]" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-bold text-white truncate">
                    {pdf.title}
                  </h3>
                  <div className="text-[11px] text-[#9ea2ae] mt-0.5 tabular-nums">
                    {pdf.subject} · {pdf.sourceType === 'local' ? 'Local PDF' : 'Hosted URL'} · {pdf.createdAt}
                  </div>
                  {pdf.sizeBytes && (
                    <div className="text-[11px] text-[#7c808e] tabular-nums">
                      {(pdf.sizeBytes / 1024).toFixed(0)} KB
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => void handleOpenPdf(pdf)}
                  className="btn-ref-bar px-3 py-1.5 text-[11px]"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Open PDF
                </button>
                {ownerUnlocked && (
                  <button
                    type="button"
                    onClick={() => void handleDeletePdf(pdf)}
                    aria-label={`Delete ${pdf.title}`}
                    className="p-2 border border-white/15 text-[#ff5a67] hover:bg-[#e0111f] hover:text-white transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Owner PIN Modal */}
      {pinModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPinModalOpen(false)}
        >
          <form
            onSubmit={handlePinSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm border border-[#ff1f2d]/60 bg-[#0b0b10] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                {pinMode === 'setup' ? 'Create Owner PIN' : 'Unlock Owner Mode'}
              </h3>
              <button
                type="button"
                onClick={() => setPinModalOpen(false)}
                className="p-1 text-[#9ea2ae] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#b5b8c4] leading-relaxed">
              Note: A client-side PIN is only a basic convenience gate inside this browser. Production security requires real backend authentication.
            </p>

            <input
              type="password"
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder={pinMode === 'setup' ? 'Set a 4+ digit PIN...' : 'Enter your PIN...'}
              className="w-full border border-white/25 bg-[#07070a] px-3 py-2 text-sm text-white focus:outline-none focus:border-[#ff1f2d]"
            />

            {pinError && <p className="text-xs text-[#ff6b76]">{pinError}</p>}

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPinModalOpen(false)} className="btn-ref-bar px-3 py-2 text-xs">
                Cancel
              </button>
              <button type="submit" className="btn-ref-crimson px-4 py-2 text-xs">
                {pinMode === 'setup' ? 'Save & Unlock' : 'Unlock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Embedded PDF Viewer Modal */}
      {viewingPdf && viewerUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          onClick={closeViewer}
        >
          <div
            className="w-full max-w-5xl h-[88vh] border border-[#ff1f2d]/60 bg-[#0b0b10] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/15 bg-[#0e0e14]">
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-white truncate">
                  {viewingPdf.title}
                </div>
                <div className="text-[11px] text-[#9ea2ae]">{viewingPdf.subject}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={viewerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ref-bar px-3 py-1.5 text-[11px]"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Tab
                </a>
                <button
                  type="button"
                  onClick={closeViewer}
                  aria-label="Close PDF viewer"
                  className="p-1.5 text-[#a8abb6] hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              title={viewingPdf.title}
              src={viewerUrl}
              className="flex-1 w-full bg-[#1a1a1f] border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
