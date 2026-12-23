import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Clock } from 'lucide-react';

/**
 * Keyboard-reorderable Timeline Strip allowing learners to reconstruct
 * key case events chronologically before submitting their verdict.
 */
export default function TimelineBuilder({ evidence = [], onOrderChange }) {
  const initialEvents = useMemo(() => {
    const items = (evidence ?? []).slice(0, 5);
    if (items.length === 0) return [];
    // Present slightly shuffled deterministically if >= 3 items
    const mapped = items.map((ev, idx) => ({
      id: ev.id,
      title: ev.title,
      expectedOrder: ev.display_order ?? idx + 1,
      timeLabel: `10:${String(12 + idx * 5).padStart(2, '0')} PM`,
    }));
    if (mapped.length >= 3) {
      return [mapped[1], mapped[0], ...mapped.slice(2)];
    }
    return mapped;
  }, [evidence]);

  const [ordered, setOrdered] = useState(initialEvents);

  function computeAccuracy(list) {
    if (list.length === 0) return 100;
    let matches = 0;
    const sorted = [...list].sort((a, b) => a.expectedOrder - b.expectedOrder);
    list.forEach((item, idx) => {
      if (sorted[idx]?.id === item.id) matches++;
    });
    return Math.round((matches / list.length) * 100);
  }

  function moveItem(index, delta) {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= ordered.length) return;
    const next = [...ordered];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setOrdered(next);
    onOrderChange?.(computeAccuracy(next), next);
  }

  if (ordered.length === 0) return null;

  return (
    <div className="rounded-xl border border-dossier-border bg-obsidian/70 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-glow">
          <Clock className="h-4 w-4" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
            Timeline Reconstruction (Earliest → Latest)
          </span>
        </div>
        <span className="font-mono text-[10px] text-dossier-dim">
          Use arrows to order events
        </span>
      </div>

      <div className="space-y-2">
        {ordered.map((item, idx) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="font-mono text-[10px] font-semibold text-amber-glow">
                #{idx + 1}
              </span>
              <span className="rounded bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-dossier-dim">
                {item.timeLabel}
              </span>
              <span className="truncate text-dossier-text">{item.title}</span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => moveItem(idx, -1)}
                disabled={idx === 0}
                aria-label={`Move ${item.title} earlier`}
                className="rounded border border-dossier-border p-1 text-dossier-muted hover:text-dossier-text disabled:opacity-30"
              >
                <ArrowUp className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => moveItem(idx, 1)}
                disabled={idx === ordered.length - 1}
                aria-label={`Move ${item.title} later`}
                className="rounded border border-dossier-border p-1 text-dossier-muted hover:text-dossier-text disabled:opacity-30"
              >
                <ArrowDown className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
