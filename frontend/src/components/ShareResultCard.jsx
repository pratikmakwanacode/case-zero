import { useState } from 'react';
import { Award, Check, Copy, Share2 } from 'lucide-react';

export default function ShareResultCard({
  caseTitle = 'Case Dossier',
  category = 'Investigation',
  totalScore = 0,
  topSkill = 'Critical Thinking',
}) {
  const [copied, setCopied] = useState(false);
  const roundedScore = Math.round(Number(totalScore) || 0);

  const shareText = [
    `CASE ZERO — Case Closed`,
    `Case: ${caseTitle} (${category})`,
    `Practice Score: ${roundedScore}/100`,
    `Top Skill Practiced: ${topSkill}`,
    `Think, don't just ask.`,
  ].join('\n');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  }

  return (
    <div className="dossier-card border-amber-dossier/40 bg-gradient-to-br from-obsidian-surface via-obsidian-surface to-amber-dossier/[0.08] p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-glow">
            <Share2 className="h-3.5 w-3.5" />
            Shareable Summary
          </span>
          <h2 className="mt-2 text-lg font-bold text-dossier-text">{caseTitle}</h2>
          <p className="mt-0.5 font-mono text-xs text-dossier-dim">{category}</p>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="btn-secondary px-3 py-1.5 text-xs"
          aria-label="Copy investigation summary"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              Copied Summary
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Summary
            </>
          )}
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
            Status
          </span>
          <p className="mt-1 font-mono text-sm font-semibold text-emerald-400">CASE CLOSED</p>
        </div>
        <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
            Practice Score
          </span>
          <p className="mt-1 font-mono text-sm font-semibold text-amber-glow">
            {roundedScore} / 100
          </p>
        </div>
        <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3">
          <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
            Top Skill
          </span>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-dossier-text">
            <Award className="h-3.5 w-3.5 text-amber-glow" />
            {topSkill}
          </p>
        </div>
      </div>
    </div>
  );
}
