import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Compass } from 'lucide-react';

const CATEGORY_BY_SKILL = {
  'Scientific Thinking': 'Scientific Mystery',
  'Digital Literacy': 'Digital Literacy',
  'Logical Reasoning': 'Logical Mystery',
  'Critical Thinking': 'Logical Mystery',
  Observation: 'Scientific Mystery',
  'Problem Solving': 'Scientific Mystery',
  'Decision Making': 'Digital Literacy',
};

export default function BlindSpotAnalytics({ skills = [] }) {
  const populated = skills.filter((s) => Number(s.evidence_count) > 0 || Number(s.score) > 0);
  if (populated.length === 0) return null;

  const sorted = [...populated].sort((a, b) => Number(b.score) - Number(a.score));
  const strongest = sorted.slice(0, 2);
  const weakest = sorted[sorted.length - 1];
  const recommendedCategory = CATEGORY_BY_SKILL[weakest?.skill_name] ?? 'Logical Mystery';

  return (
    <section className="dossier-card mt-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dossier-border pb-4">
        <div className="flex items-center gap-2 text-amber-glow">
          <Compass className="h-4 w-4" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em]">
            Strengths &amp; Blind-Spot Diagnosis
          </h2>
        </div>
        <span className="font-mono text-[10px] text-dossier-dim">ACTIONABLE NEXT STEP</span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Strongest Dimensions
          </div>
          <div className="mt-3 space-y-2">
            {strongest.map((item) => (
              <div key={item.skill_name} className="flex items-center justify-between text-xs">
                <span className="text-dossier-text">{item.skill_name}</span>
                <span className="font-mono font-semibold text-emerald-300">
                  {Math.round(Number(item.score))}% (Strong)
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-amber-dossier/40 bg-amber-dossier/10 p-4">
          <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-glow">
            <AlertTriangle className="h-3.5 w-3.5" />
            Primary Blind Spot
          </div>
          <div className="mt-3 flex items-center justify-between text-xs">
            <span className="font-medium text-dossier-text">{weakest.skill_name}</span>
            <span className="font-mono font-semibold text-amber-glow">
              {Math.round(Number(weakest.score))}% (Watch Out)
            </span>
          </div>
          <p className="mt-2 text-xs text-dossier-muted">
            Recommended next focus: <strong className="text-dossier-text">{recommendedCategory}</strong>{' '}
            cases to sharpen {weakest.skill_name}.
          </p>
          <Link to="/cases" className="btn-secondary mt-3 inline-flex px-3 py-1.5 text-[11px]">
            Practice {recommendedCategory}
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </section>
  );
}
