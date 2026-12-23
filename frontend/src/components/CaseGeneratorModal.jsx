import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  FileUp,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { generateCaseFromReport } from '../services/api.js';

const MAX_BYTES = 2 * 1024 * 1024;

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read uploaded file.'));
    reader.readAsDataURL(file);
  });
}

export default function CaseGeneratorModal({ isOpen, onClose, onDraftGenerated }) {
  const [reportText, setReportText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [roomTheme, setRoomTheme] = useState('cyber_ops');
  const [difficulty, setDifficulty] = useState('Intermediate');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!isOpen) return null;

  async function handleFileChange(event) {
    setError('');
    const file = event.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.txt') && !lower.endsWith('.pdf')) {
      setError('Only .txt or .pdf incident reports are supported.');
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('File exceeds the 2 MB limit.');
      return;
    }

    try {
      const base64 = await readFileAsBase64(file);
      setSelectedFile({
        name: file.name,
        mimeType: file.type || (lower.endsWith('.pdf') ? 'application/pdf' : 'text/plain'),
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        base64,
      });
    } catch (err) {
      setError(err.message || 'Unable to load file.');
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!selectedFile && reportText.trim().length < 20) {
      setError('Paste at least 20 characters of report text or upload a .txt / .pdf file.');
      return;
    }

    setGenerating(true);
    try {
      const data = await generateCaseFromReport({
        reportText: reportText.trim(),
        fileName: selectedFile?.name || '',
        mimeType: selectedFile?.mimeType || '',
        fileBase64: selectedFile?.base64 || '',
        roomTheme,
        difficulty,
      });
      setResult(data);
      onDraftGenerated?.(data);
    } catch (err) {
      setError(err.message || 'Failed to synthesize draft case from report.');
    } finally {
      setGenerating(false);
    }
  }

  function handleReset() {
    setResult(null);
    setError('');
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-generator-modal-title"
    >
      <div className="dossier-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-dossier-muted hover:bg-obsidian-elevated hover:text-dossier-text"
          aria-label="Close report generator"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-amber-glow">
          <Sparkles className="h-4 w-4" />
          <span className="font-mono text-xs uppercase tracking-widest">
            AI Case Synthesis // Draft Only
          </span>
        </div>
        <h2
          id="case-generator-modal-title"
          className="mt-1.5 text-lg font-bold text-dossier-text"
        >
          Generate Case from Incident Report (.pdf / .txt)
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-dossier-muted">
          Extracts key events inside an untrusted-document boundary, synthesizes 5 evidence items
          (including a red herring &amp; forensic log), 2 clue links, 3 Socratic hints, and a 100%
          deterministic rubric. Always saved as <span className="font-mono text-amber-glow">draft</span>.
        </p>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!result ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="font-mono text-[11px] uppercase tracking-wider text-dossier-muted">
                  3D Room Theme
                </span>
                <select
                  value={roomTheme}
                  onChange={(e) => setRoomTheme(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-dossier-border bg-obsidian-elevated px-3 py-2 text-xs text-dossier-text focus:border-amber-glow focus:outline-none"
                >
                  <option value="cyber_ops">cyber_ops (Digital Literacy)</option>
                  <option value="museum">museum (Logical Mystery)</option>
                  <option value="science_lab">science_lab (Scientific Mystery)</option>
                </select>
              </label>

              <label className="block">
                <span className="font-mono text-[11px] uppercase tracking-wider text-dossier-muted">
                  Target Difficulty
                </span>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-dossier-border bg-obsidian-elevated px-3 py-2 text-xs text-dossier-text focus:border-amber-glow focus:outline-none"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </label>
            </div>

            <div>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-dossier-borderHover bg-obsidian-elevated/60 px-4 py-3 transition-colors hover:border-amber-glow/60">
                <div className="flex items-center gap-3">
                  <FileUp className="h-4 w-4 text-amber-glow" />
                  <div>
                    <p className="text-xs font-medium text-dossier-text">
                      {selectedFile
                        ? `${selectedFile.name} (${selectedFile.sizeKb} KB)`
                        : 'Upload .pdf or .txt incident report (max 2 MB)'}
                    </p>
                    <p className="text-[11px] text-dossier-dim">
                      Parsed server-side inside &lt;untrusted_source_document&gt; isolation
                    </p>
                  </div>
                </div>
                <input
                  type="file"
                  accept=".txt,.pdf,text/plain,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                {selectedFile && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setSelectedFile(null);
                    }}
                    className="rounded px-2 py-1 font-mono text-[10px] text-dossier-muted hover:bg-obsidian-surface hover:text-rose-300"
                  >
                    Clear
                  </button>
                )}
              </label>
            </div>

            <label className="block">
              <span className="font-mono text-[11px] uppercase tracking-wider text-dossier-muted">
                Or Paste Incident Report / Post-Mortem Text
              </span>
              <textarea
                rows={5}
                value={reportText}
                onChange={(e) => setReportText(e.target.value)}
                placeholder="Paste raw incident timeline, access logs, or case notes..."
                className="mt-1 w-full rounded-xl border border-dossier-border bg-obsidian-elevated px-3 py-2.5 text-xs text-dossier-text placeholder:text-dossier-dim focus:border-amber-glow focus:outline-none"
              />
            </label>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button type="button" onClick={onClose} className="btn-secondary text-xs">
                Cancel
              </button>
              <button
                type="submit"
                disabled={generating}
                className="btn-primary text-xs"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Synthesizing Draft...
                  </>
                ) : (
                  <>
                    <FileText className="h-3.5 w-3.5" />
                    Synthesize Draft Case
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-3 py-2.5">
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Saved as <strong className="font-mono uppercase">{result.status}</strong> •{' '}
                  {result.draft?.evidence?.length ?? 5} evidence items • Rubric 100%
                </span>
              </div>
              <span className="font-mono text-[10px] text-emerald-400">
                {result.draft?.room_theme}
              </span>
            </div>

            <div className="rounded-xl border border-dossier-border bg-obsidian-elevated/70 p-4">
              <p className="text-sm font-semibold text-dossier-text">{result.draft?.title}</p>
              <p className="mt-1 text-xs text-dossier-muted">{result.draft?.briefing}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.draft?.evidence?.map((ev, i) => (
                  <span
                    key={`${ev.title}-${i}`}
                    className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                      ev.is_red_herring
                        ? 'border-amber-500/35 bg-amber-950/30 text-amber-300'
                        : 'border-dossier-border bg-obsidian-surface text-dossier-muted'
                    }`}
                  >
                    {ev.evidence_type}: {ev.title}
                    {ev.is_red_herring ? ' (red_herring)' : ''}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button type="button" onClick={handleReset} className="btn-secondary text-xs">
                Generate Another
              </button>
              <button type="button" onClick={onClose} className="btn-primary text-xs">
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
