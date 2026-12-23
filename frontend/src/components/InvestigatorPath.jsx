import { CheckCircle2, FileSearch, GitBranch, Lightbulb, Scale } from 'lucide-react';

const EVENT_CONFIG = {
  evidence_viewed: { label: 'CLUE_INSPECTED', icon: FileSearch, color: 'text-emerald-400' },
  clue_connected: { label: 'LINK_CREATED', icon: GitBranch, color: 'text-amber-glow' },
  contradiction_found: { label: 'CONTRADICTION_FOUND', icon: GitBranch, color: 'text-amber-300' },
  hint_requested: { label: 'HINT_USED', icon: Lightbulb, color: 'text-cyan-300' },
  verdict_submitted: { label: 'VERDICT_SUBMITTED', icon: Scale, color: 'text-emerald-300' },
};

export default function InvestigatorPath({ events = [] }) {
  if (!Array.isArray(events) || events.length === 0) return null;

  return (
    <section className="dossier-card p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
          Investigator Path Review
        </h2>
        <span className="font-mono text-[10px] text-dossier-dim">{events.length} STEPS</span>
      </div>

      <ol className="mt-4 space-y-3 border-l border-dossier-border pl-4">
        {events.map((ev, idx) => {
          const cfg = EVENT_CONFIG[ev.event_type] ?? {
            label: String(ev.event_type || 'STEP').toUpperCase(),
            icon: CheckCircle2,
            color: 'text-dossier-muted',
          };
          const Icon = cfg.icon;
          return (
            <li key={`${ev.event_type}-${idx}`} className="relative text-xs">
              <span className="absolute -left-[21px] top-0.5 flex h-3 w-3 items-center justify-center rounded-full bg-obsidian ring-2 ring-dossier-border">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-glow" />
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Icon className={`h-3.5 w-3.5 ${cfg.color}`} />
                <span className={`font-mono text-[10px] font-semibold ${cfg.color}`}>
                  {cfg.label}
                </span>
                {ev.relative_time && (
                  <span className="font-mono text-[10px] text-dossier-dim">
                    {ev.relative_time}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
