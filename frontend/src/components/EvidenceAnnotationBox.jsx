import { useEffect, useState } from 'react';
import { Bookmark, BookmarkCheck, Check, Loader2, StickyNote } from 'lucide-react';

export default function EvidenceAnnotationBox({
  evidenceId,
  annotationText = '',
  isKeyClue = false,
  onSaveAnnotation,
}) {
  const [text, setText] = useState(annotationText);
  const [keyClue, setKeyClue] = useState(Boolean(isKeyClue));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setText(annotationText ?? '');
    setKeyClue(Boolean(isKeyClue));
    setSaved(false);
  }, [evidenceId, annotationText, isKeyClue]);

  async function persist(nextText, nextKeyClue) {
    if (!onSaveAnnotation || !evidenceId) return;
    setSaving(true);
    setSaved(false);
    try {
      await onSaveAnnotation(evidenceId, {
        annotationText: nextText,
        isKeyClue: nextKeyClue,
      });
      setSaved(true);
    } finally {
      setSaving(false);
    }
  }

  function handleToggleKeyClue() {
    const next = !keyClue;
    setKeyClue(next);
    persist(text, next);
  }

  return (
    <div className="mt-4 rounded-xl border border-dossier-border bg-obsidian/80 p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-dossier-muted">
          <StickyNote className="h-3.5 w-3.5 text-amber-glow" />
          Pinpoint Annotation
        </div>

        <button
          type="button"
          onClick={handleToggleKeyClue}
          disabled={saving}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
            keyClue
              ? 'border-amber-dossier/60 bg-amber-dossier/20 text-amber-glow'
              : 'border-dossier-border bg-obsidian-surface text-dossier-muted hover:text-dossier-text'
          }`}
        >
          {keyClue ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
          {keyClue ? 'Key Clue' : 'Mark Key Clue'}
        </button>
      </div>

      <textarea
        rows={2}
        maxLength={500}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setSaved(false);
        }}
        placeholder="Jot a sticky-note observation on this specific artifact..."
        className="w-full resize-none rounded-lg border border-dossier-border bg-obsidian-surface p-2.5 text-xs text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none"
      />

      <div className="mt-2 flex items-center justify-between">
        <span className="font-mono text-[10px] text-dossier-dim">
          {saving ? 'Syncing...' : saved ? 'Annotation saved' : 'Persists to dossier'}
        </span>
        <button
          type="button"
          onClick={() => persist(text, keyClue)}
          disabled={saving}
          className="btn-secondary px-2.5 py-1 text-[11px]"
        >
          {saving ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : saved ? (
            <Check className="h-3 w-3 text-emerald-400" />
          ) : null}
          Save Note
        </button>
      </div>
    </div>
  );
}
