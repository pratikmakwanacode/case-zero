import { Lock, Unlock } from 'lucide-react';

/**
 * Sealed Dossier Envelope for high-value clues gated by `locked_until_link`.
 */
export default function EvidenceEnvelope({
  title = 'Sealed Dossier',
  locked = true,
  requirementText = 'Link a contradiction on the Clue Board to break the wax seal.',
}) {
  return (
    <div
      className={`rounded-xl border p-4 transition-all ${
        locked
          ? 'border-rose-500/40 bg-rose-950/20'
          : 'border-emerald-500/40 bg-emerald-950/15'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex h-7 w-7 items-center justify-center rounded-full border ${
              locked
                ? 'border-rose-500/60 bg-rose-600/20 text-rose-300'
                : 'border-emerald-500/60 bg-emerald-600/20 text-emerald-300'
            }`}
          >
            {locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          </span>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-amber-glow">
              {locked ? 'Sealed Envelope // Locked' : 'Wax Seal Broken // Unlocked'}
            </p>
            <h3 className="text-xs font-semibold text-dossier-text">{title}</h3>
          </div>
        </div>
      </div>
      {locked && (
        <p className="mt-2.5 text-[11px] leading-relaxed text-dossier-muted">{requirementText}</p>
      )}
    </div>
  );
}
