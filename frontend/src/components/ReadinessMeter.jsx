import { CheckCircle2, Circle, ShieldCheck } from 'lucide-react';

export default function ReadinessMeter({
  verdict = '',
  explanation = '',
  selectedEvidenceCount = 0,
  clueConnectionCount = 0,
}) {
  const checks = [
    {
      id: 'verdict',
      label: 'Verdict statement entered (15+ chars)',
      passed: verdict.trim().length >= 15,
      hint: 'Write a clear one-sentence conclusion.',
    },
    {
      id: 'explanation',
      label: 'Reasoning explanation depth (60+ chars)',
      passed: explanation.trim().length >= 60,
      hint: 'Explain how your evidence rules out alternatives.',
    },
    {
      id: 'evidence',
      label: 'Supporting evidence cited (2+ items)',
      passed: selectedEvidenceCount >= 2,
      hint: 'Consider citing at least 2 evidence items to strengthen your case.',
    },
    {
      id: 'connections',
      label: 'Clue Board links made (1+ link)',
      passed: clueConnectionCount >= 1,
      hint: 'Link corroborating clues on the Clue Board when possible.',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const percent = Math.round((passedCount / checks.length) * 100);
  const firstPending = checks.find((c) => !c.passed);

  return (
    <div className="rounded-xl border border-dossier-border bg-obsidian/80 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-dossier-text">
            Argument Readiness Meter
          </h2>
        </div>
        <span
          className={`font-mono text-xs font-semibold ${
            percent === 100 ? 'text-emerald-400' : 'text-amber-glow'
          }`}
        >
          {passedCount}/{checks.length} CHECKS ({percent}%)
        </span>
      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-obsidian-surface">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            percent === 100
              ? 'bg-emerald-400'
              : 'bg-gradient-to-r from-amber-dossier to-amber-glow'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {checks.map((item) => (
          <div key={item.id} className="flex items-center gap-2 text-xs">
            {item.passed ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-dossier-dim" />
            )}
            <span className={item.passed ? 'text-dossier-text' : 'text-dossier-muted'}>
              {item.label}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11px] text-dossier-dim">
        {firstPending
          ? firstPending.hint
          : 'Argument structure looks complete — ready to submit whenever you are.'}
      </p>
    </div>
  );
}
