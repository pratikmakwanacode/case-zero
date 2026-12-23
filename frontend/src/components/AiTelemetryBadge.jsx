import { Activity } from 'lucide-react';

/**
 * Minimal dev/admin-only floating telemetry badge showing OpenRouter token cost,
 * response latency (ms), Circuit Breaker state, and fallback count.
 */
export default function AiTelemetryBadge({ telemetry = null }) {
  if (!telemetry) return null;

  const cost = Number(telemetry.totalEstimatedCostUsd ?? telemetry.lastEstimatedCostUsd ?? 0);
  const latencyMs = Number(telemetry.lastLatencyMs ?? 0);
  const circuitState = telemetry.circuitState || 'CLOSED';
  const fallbackCount = Number(telemetry.fallbackCount ?? 0);

  const breakerColor =
    circuitState === 'CLOSED'
      ? 'text-emerald-400 border-emerald-500/35 bg-emerald-500/10'
      : circuitState === 'HALF_OPEN'
        ? 'text-amber-300 border-amber-500/35 bg-amber-500/10'
        : 'text-rose-300 border-rose-500/35 bg-rose-500/10';

  return (
    <div
      className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-dossier-border bg-obsidian-surface/90 px-2.5 py-1 font-mono text-[10px] text-dossier-muted backdrop-blur-md"
      title="AI Gateway Telemetry (Admin / Dev View)"
    >
      <span className="inline-flex items-center gap-1 text-amber-glow">
        <Activity className="h-3 w-3" />
        ~${cost.toFixed(4)}
      </span>
      <span className="text-dossier-dim">•</span>
      <span>{latencyMs}ms</span>
      <span className="text-dossier-dim">•</span>
      <span className={`rounded border px-1.5 py-0.5 ${breakerColor}`}>{circuitState}</span>
      <span className="text-dossier-dim">•</span>
      <span>FB:{fallbackCount}</span>
    </div>
  );
}
