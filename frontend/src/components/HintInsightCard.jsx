import { Lightbulb, Sparkles } from 'lucide-react';

export default function HintInsightCard({ hintSummary = null }) {
  if (!hintSummary) return null;

  const hintsUsed = Number(hintSummary.hints_used) || 0;
  const reviewedBefore = Number(hintSummary.evidence_reviewed_before_hint) || 0;
  const reflectionNote =
    hintSummary.reflection_note ??
    'CASE ZERO rewards inspecting evidence and testing hypotheses before asking for nudges.';

  return (
    <section className="dossier-card border-amber-dossier/30 bg-obsidian-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dossier-border pb-3">
        <div className="flex items-center gap-2">
          <Lightbulb className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Hint Efficiency &amp; Independence
          </h2>
        </div>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-amber-glow">
          <Sparkles className="h-3 w-3" />
          Think Before Asking
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
            Socratic Hints Used
          </span>
          <p className="mt-1 font-mono text-lg font-bold text-dossier-text">
            {hintsUsed} <span className="text-xs font-normal text-dossier-dim">/ 3</span>
          </p>
        </div>

        <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
          <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
            Evidence Reviewed Before First Hint
          </span>
          <p className="mt-1 font-mono text-lg font-bold text-emerald-400">
            {reviewedBefore}{' '}
            <span className="text-xs font-normal text-dossier-dim">
              {reviewedBefore === 1 ? 'artifact' : 'artifacts'}
            </span>
          </p>
        </div>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-dossier-muted">{reflectionNote}</p>
    </section>
  );
}
