/**
 * Sleek corner title card shown only when Director Mode (Projector / Pitch Mode) is active.
 */
export default function DirectorMode({ active = false, caseId = '', caseTitle = '' }) {
  if (!active) return null;

  const shortCode = caseId ? `CASE-${String(caseId).slice(-3).toUpperCase()}` : 'CASE-000';

  return (
    <div
      role="status"
      aria-label="Director Mode active"
      className="pointer-events-none absolute left-5 top-5 z-30 rounded-xl border border-amber-dossier/50 bg-obsidian/85 px-4 py-3 shadow-dossier backdrop-blur-md"
    >
      <div className="flex items-center gap-2">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-glow" />
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-glow">
          CASE ZERO // LIVE DEMO
        </span>
      </div>
      <p className="mt-1 text-sm font-semibold text-dossier-text">
        {shortCode} • {caseTitle || 'Active Investigation'}
      </p>
      <p className="mt-1 font-mono text-[10px] text-dossier-dim">
        Press <kbd className="rounded border border-dossier-border bg-obsidian-surface px-1 py-0.5 text-amber-glow">Esc</kbd> to exit Director Mode
      </p>
    </div>
  );
}
