import { useState } from 'react';
import { ChevronDown, ChevronUp, GitCompare, Lightbulb, ShieldAlert } from 'lucide-react';

export default function CounterfactualPanel({
  submittedVerdict = '',
  submittedExplanation = '',
  counterfactuals = null,
  canonicalConclusion = '',
}) {
  const [openIndex, setOpenIndex] = useState(0);

  if (!counterfactuals && !canonicalConclusion) return null;

  const intended = counterfactuals?.expected_conclusion || canonicalConclusion;
  const alternatives = counterfactuals?.acceptable_alternatives ?? [];
  const contradictionNotes = counterfactuals?.contradiction_notes ?? [];

  const cards = [
    ...contradictionNotes.map((item) => ({
      title: item.theory ?? 'Alternative Hypothesis',
      status: item.status ?? 'Contradicted',
      refs: Array.isArray(item.evidence_refs) ? item.evidence_refs : [],
      explanation: item.explanation ?? '',
    })),
    ...alternatives.map((alt, idx) => ({
      title: `Acceptable Framing #${idx + 1}`,
      status: 'Supported',
      refs: [],
      explanation: alt,
    })),
  ];

  return (
    <section className="dossier-card space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dossier-border pb-3">
        <div className="flex items-center gap-2">
          <GitCompare className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            What-If Counterfactual Replay
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-amber-glow">
          Multiple Hypotheses
        </span>
      </div>

      {/* Side-by-Side Comparison */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-dossier-border bg-obsidian/80 p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
            Your Submitted Hypothesis
          </span>
          <p className="mt-2 text-sm font-semibold text-dossier-text">{submittedVerdict}</p>
          <p className="mt-1.5 text-xs leading-relaxed text-dossier-muted">
            {submittedExplanation}
          </p>
        </div>

        <div className="rounded-xl border border-amber-dossier/40 bg-amber-dossier/[0.05] p-4">
          <span className="font-mono text-[10px] uppercase tracking-wider text-amber-glow">
            Intended Explanation
          </span>
          <p className="mt-2 text-xs leading-relaxed text-dossier-text">{intended}</p>
        </div>
      </div>

      {/* Interactive Accordion for Alternative Theories */}
      {cards.length > 0 && (
        <div>
          <h3 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-dossier-muted">
            Why Alternative Theories Fail (or Succeed)
          </h3>

          <div className="space-y-2.5">
            {cards.map((card, idx) => {
              const isOpen = openIndex === idx;
              const isSupported = card.status.toLowerCase() === 'supported';

              return (
                <div
                  key={`${card.title}-${idx}`}
                  className="overflow-hidden rounded-xl border border-dossier-border bg-obsidian/90"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-obsidian-elevated/50"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isSupported ? (
                        <Lightbulb className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <span className="truncate text-xs font-semibold text-dossier-text">
                        {card.title}
                      </span>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase ${
                          isSupported
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
                            : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                        }`}
                      >
                        {card.status}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="h-4 w-4 text-dossier-dim" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-dossier-dim" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-dossier-border/80 px-4 py-3 text-xs leading-relaxed text-dossier-muted">
                      <p>{card.explanation}</p>
                      {card.refs.length > 0 && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] text-dossier-dim">EVIDENCE:</span>
                          {card.refs.map((ref) => (
                            <span
                              key={ref}
                              className="rounded border border-amber-dossier/30 bg-amber-dossier/10 px-1.5 py-0.5 font-mono text-[10px] text-amber-glow"
                            >
                              {ref}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
