import { BarChart2 } from 'lucide-react';

export default function BenchmarkCard({
  benchmarks = null,
  userScore = 0,
  userEvidenceCount = 0,
  userConnectionsCount = 0,
  userHintsUsed = 0,
}) {
  if (!benchmarks) return null;

  return (
    <section className="dossier-card p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-dossier-border pb-3">
        <div className="flex items-center gap-2">
          <BarChart2 className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Your Run vs. Platform Average
          </h2>
        </div>
        <span className="font-mono text-[10px] text-dossier-dim">
          {benchmarks.completed_count} COMPLETED RUNS
        </span>
      </div>

      {!benchmarks.ready ? (
        <p className="text-xs leading-relaxed text-dossier-muted">
          Not enough completed runs yet for benchmarks ({benchmarks.completed_count}/5 completed).
          Aggregate benchmarks unlock automatically once at least 5 learners finish this case.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              Score
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-amber-glow">
              You: {Math.round(Number(userScore))}%
            </p>
            <p className="font-mono text-[11px] text-dossier-muted">
              Avg: {benchmarks.avg_total_score}%
            </p>
          </div>

          <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              Evidence Cited
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-dossier-text">
              You: {userEvidenceCount}
            </p>
            <p className="font-mono text-[11px] text-dossier-muted">
              Avg: {benchmarks.avg_evidence_count}
            </p>
          </div>

          <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              Clue Links
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-dossier-text">
              You: {userConnectionsCount}
            </p>
            <p className="font-mono text-[11px] text-dossier-muted">
              Avg: {benchmarks.avg_clue_connections}
            </p>
          </div>

          <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              No-Hint Solves
            </span>
            <p className="mt-1 font-mono text-sm font-bold text-emerald-400">
              You: {userHintsUsed === 0 ? 'Independent' : `${userHintsUsed} hint(s)`}
            </p>
            <p className="font-mono text-[11px] text-dossier-muted">
              Platform: {benchmarks.pct_solved_without_hints}%
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
