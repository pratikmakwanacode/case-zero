import { useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw, Target, Zap } from 'lucide-react';
import { generateMiniDrill } from '../services/api.js';

export default function MiniDrillCard({ investigationId }) {
  const [drill, setDrill] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleGenerate() {
    if (!investigationId || loading) return;
    setLoading(true);
    setError('');
    setSelectedIndex(null);

    try {
      const data = await generateMiniDrill(investigationId);
      setDrill(data?.drill ?? null);
    } catch (err) {
      setError(err.message || 'Unable to generate mini-drill right now.');
    } finally {
      setLoading(false);
    }
  }

  const isAnswered = selectedIndex !== null && drill;
  const isCorrect = isAnswered && selectedIndex === drill.correct_index;

  return (
    <div className="dossier-card border-amber-dossier/30 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
            60-Second Targeted Mini-Drill
          </h2>
        </div>

        {drill ? (
          <div className="flex items-center gap-2">
            {drill.is_fallback && (
              <span className="rounded-full border border-dossier-border bg-obsidian px-2 py-0.5 font-mono text-[10px] text-dossier-muted">
                Offline Practice Mode
              </span>
            )}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="btn-secondary px-2.5 py-1 text-[11px]"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
              New Drill
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading}
            className="btn-primary px-3.5 py-1.5 text-xs"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Building Drill...
              </>
            ) : (
              <>
                <Zap className="h-3.5 w-3.5" />
                Practice Lowest Dimension
              </>
            )}
          </button>
        )}
      </div>

      {!drill && !loading && !error && (
        <p className="mt-2.5 text-xs leading-relaxed text-dossier-muted">
          Turn feedback into action with a 60-second micro-exercise tailored to your lowest-scoring
          rubric dimension in this case.
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-xs text-rose-300">
          {error}
        </p>
      )}

      {drill && (
        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-amber-dossier/40 bg-amber-dossier/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-amber-glow">
              Focus: {drill.target_dimension} ({drill.lowest_score}/100)
            </span>
          </div>

          <p className="text-sm font-medium leading-relaxed text-dossier-text">{drill.prompt}</p>

          <div className="space-y-2">
            {(drill.options ?? []).map((option, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isSelected = selectedIndex === idx;
              const isRightOption = idx === drill.correct_index;

              let optionStyle =
                'border-dossier-border bg-obsidian/70 text-dossier-muted hover:border-amber-dossier/50 hover:text-dossier-text';

              if (isAnswered) {
                if (isRightOption) {
                  optionStyle =
                    'border-emerald-500/60 bg-emerald-500/10 text-emerald-200';
                } else if (isSelected) {
                  optionStyle =
                    'border-amber-500/60 bg-amber-500/10 text-amber-200';
                } else {
                  optionStyle = 'border-dossier-border/60 bg-obsidian/40 text-dossier-dim';
                }
              }

              return (
                <button
                  key={letter}
                  type="button"
                  disabled={isAnswered}
                  onClick={() => setSelectedIndex(idx)}
                  className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ${optionStyle}`}
                >
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-current font-mono text-[10px] font-semibold">
                    {letter}
                  </span>
                  <span className="leading-relaxed">{option}</span>
                </button>
              );
            })}
          </div>

          {isAnswered && (
            <div
              className={`rounded-lg border p-3.5 text-xs leading-relaxed ${
                isCorrect
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-amber-dossier/40 bg-amber-dossier/10 text-amber-100'
              }`}
            >
              <div className="mb-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isCorrect ? 'Sharp Reasoning!' : 'Good Attempt — Key Takeaway'}
              </div>
              <p>{drill.explanation}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
