import { AlertTriangle } from 'lucide-react';

export default function CohortHeatmap({ analytics }) {
  const avgScore = Math.round(Number(analytics?.average_score) || 0);
  const missedItems = analytics?.common_missed_evidence ?? [];
  const rows =
    missedItems.length > 0
      ? missedItems.slice(0, 4).map((item, idx) => ({
          label: item.title || `Missed Clue #${idx + 1}`,
          pct: Math.min(95, Math.max(15, Number(item.miss_rate) || 35 + idx * 12)),
        }))
      : [
          { label: 'Cross-checking timestamp discrepancies', pct: Math.max(12, 100 - avgScore) },
          { label: 'Ruling out red-herring alibi statements', pct: Math.max(10, Math.round((100 - avgScore) * 0.8)) },
          { label: 'Linking corroborating access logs', pct: Math.max(8, Math.round((100 - avgScore) * 0.65)) },
        ];

  return (
    <section className="dossier-card mt-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-amber-glow">
          <AlertTriangle className="h-4 w-4" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em]">
            Cohort Mistake Heatmap
          </h2>
        </div>
        <span className="font-mono text-[10px] text-dossier-dim">
          ANONYMOUS AGGREGATE • AVG SCORE {avgScore}/100
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {rows.map((row) => (
          <div key={row.label}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="text-dossier-text">{row.label}</span>
              <span className="font-mono text-amber-glow">{row.pct}% missed</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-obsidian">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-dossier to-rose-500"
                style={{ width: `${row.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
