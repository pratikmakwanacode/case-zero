import { Clock, Eye, GitBranch, Lightbulb, Scale } from 'lucide-react';

const EVENT_META = {
  evidence_viewed: {
    label: 'Inspected Evidence',
    icon: Eye,
    color: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  },
  clue_connected: {
    label: 'Connected Clues',
    icon: GitBranch,
    color: 'text-amber-glow border-amber-dossier/40 bg-amber-dossier/10',
  },
  hint_requested: {
    label: 'Consulted AI Mentor',
    icon: Lightbulb,
    color: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
  },
  verdict_submitted: {
    label: 'Submitted Final Verdict',
    icon: Scale,
    color: 'text-amber-300 border-amber-glow/50 bg-amber-glow/15',
  },
};

export default function ReplayTimeline({ events = [] }) {
  if (!Array.isArray(events) || events.length === 0) return null;

  return (
    <section className="dossier-card p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-dossier-border pb-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Investigation Replay Timeline
          </h2>
        </div>
        <span className="font-mono text-[10px] text-dossier-dim">
          {events.length} RECORDED {events.length === 1 ? 'STEP' : 'STEPS'}
        </span>
      </div>

      <ol className="flex flex-col gap-3 md:flex-row md:flex-wrap">
        {events.map((ev, idx) => {
          const meta = EVENT_META[ev.event_type] ?? {
            label: ev.event_type,
            icon: Clock,
            color: 'text-dossier-muted border-dossier-border bg-obsidian',
          };
          const Icon = meta.icon;

          return (
            <li
              key={ev.id ?? idx}
              className="flex items-center gap-2.5 rounded-xl border border-dossier-border bg-obsidian/80 px-3.5 py-2.5 text-xs"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${meta.color}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="font-medium text-dossier-text">{meta.label}</p>
                <p className="font-mono text-[10px] text-dossier-dim">
                  {ev.relative_time}
                  {ev.event_type === 'verdict_submitted' &&
                  Number.isFinite(ev.payload?.elapsed_seconds)
                    ? ` • Focus ${Math.floor(ev.payload.elapsed_seconds / 60)}m ${
                        ev.payload.elapsed_seconds % 60
                      }s`
                    : ''}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
