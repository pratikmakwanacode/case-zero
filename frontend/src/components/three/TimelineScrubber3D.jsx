import { Clock } from 'lucide-react';

export const TIMELINE_PHASES = [
  { id: 'all', label: 'All' },
  { id: 'before', label: 'T-1: Before' },
  { id: 'incident', label: 'T0: Incident' },
  { id: 'after', label: 'T+1: After' },
];

/**
 * Infers a reconstruction timeline phase ('before' | 'incident' | 'after')
 * from evidence metadata or display_order without requiring DB schema changes.
 */
export function inferEvidencePhase(item, index = 0) {
  if (item?.phase && ['before', 'incident', 'after'].includes(item.phase)) {
    return item.phase;
  }

  const order = Number(item?.display_order) || index + 1;
  if (order === 1 || order === 2) return 'before';
  if (order === 3 || order === 4) return 'incident';
  return 'after';
}

export default function TimelineScrubber3D({ phase = 'all', onChangePhase }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-16 z-20 flex justify-center px-3">
      <div
        role="group"
        aria-label="3D reconstruction timeline scrubber"
        className="pointer-events-auto inline-flex flex-wrap items-center gap-1 rounded-xl border border-amber-dossier/40 bg-obsidian/92 p-1 shadow-dossier backdrop-blur-md"
      >
        <span className="inline-flex items-center gap-1 px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-glow">
          <Clock className="h-3 w-3" />
          Phase
        </span>
        {TIMELINE_PHASES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onChangePhase(item.id)}
            className={`rounded-lg px-2.5 py-1 font-mono text-[10px] font-medium transition-colors ${
              phase === item.id
                ? 'bg-amber-dossier/25 text-amber-glow'
                : 'text-dossier-muted hover:bg-obsidian-surface hover:text-dossier-text'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
