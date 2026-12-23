import { ArrowRight, History } from 'lucide-react';

export default function HypothesisLog({
  snapshots = [],
  finalVerdict = '',
}) {
  if (!Array.isArray(snapshots) || snapshots.length === 0) return null;

  const firstTheory = snapshots[0];
  const revisedTheory = snapshots.length > 1 ? snapshots[snapshots.length - 1] : null;

  return (
    <section className="dossier-card space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dossier-border pb-3">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Hypothesis Evolution
          </h2>
        </div>
        <span className="font-mono text-[10px] text-dossier-dim">
          {snapshots.length} {snapshots.length === 1 ? 'SNAPSHOT' : 'SNAPSHOTS'}
        </span>
      </div>

      {/* First Theory -> Revised Theory -> Final Verdict */}
      <div className="grid gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-dossier-border bg-obsidian/80 p-4">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
            <span>First Theory</span>
            <span>{firstTheory.evidenceCount ?? 0} clues</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-dossier-text">{firstTheory.text}</p>
        </div>

        <div className="rounded-xl border border-amber-dossier/30 bg-amber-dossier/[0.04] p-4">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-amber-glow">
            <span className="inline-flex items-center gap-1">
              <ArrowRight className="h-3 w-3" />
              Revised Theory
            </span>
            <span>
              {revisedTheory
                ? `${revisedTheory.evidenceCount ?? 0} clues`
                : 'Single snapshot'}
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-dossier-text">
            {revisedTheory
              ? revisedTheory.text
              : 'You maintained your initial hypothesis through submission.'}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.05] p-4">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-emerald-400">
            <span className="inline-flex items-center gap-1">
              <ArrowRight className="h-3 w-3" />
              Final Verdict
            </span>
            <span>LOCKED</span>
          </div>
          <p className="mt-2 text-xs font-semibold leading-relaxed text-dossier-text">
            {finalVerdict}
          </p>
        </div>
      </div>
    </section>
  );
}
