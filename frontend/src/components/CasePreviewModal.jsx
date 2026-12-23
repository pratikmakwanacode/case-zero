import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Clock, Loader2, ShieldCheck, X } from 'lucide-react';
import AssistModeSelector from './AssistModeSelector.jsx';

const DURATION_BY_DIFFICULTY = {
  Beginner: '10–15 min',
  Intermediate: '15–20 min',
  Advanced: '20–30 min',
};

const SKILLS_BY_CATEGORY = {
  'Logical Mystery': ['Critical Thinking', 'Logical Reasoning', 'Observation', 'Decision Making'],
  'Scientific Mystery': ['Scientific Thinking', 'Observation', 'Problem Solving', 'Critical Thinking'],
  'Digital Literacy': ['Digital Literacy', 'Critical Thinking', 'Observation', 'Decision Making'],
};

export default function CasePreviewModal({
  dossier,
  isStarting = false,
  onClose,
  onLaunch,
}) {
  const [assistMode, setAssistMode] = useState('standard');

  useEffect(() => {
    if (!dossier) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dossier, onClose]);

  const duration = DURATION_BY_DIFFICULTY[dossier?.difficulty] ?? '15 min';
  const practicedSkills = SKILLS_BY_CATEGORY[dossier?.category] ?? [
    'Critical Thinking',
    'Logical Reasoning',
    'Observation',
  ];

  return (
    <AnimatePresence>
      {dossier && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            role="dialog"
            aria-modal="true"
            aria-label={`Dossier preview for ${dossier.title}`}
            className="dossier-card w-full max-w-xl bg-obsidian-surface p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-dossier-border pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-amber-glow">
                    {dossier.category}
                  </span>
                  <span className="rounded-full border border-dossier-border bg-obsidian px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-dossier-muted">
                    {dossier.difficulty}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-dossier-dim">
                    <Clock className="h-3 w-3" />
                    {duration}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-bold text-dossier-text">{dossier.title}</h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close dossier preview"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-dossier-border text-dossier-muted hover:text-dossier-text"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-dossier-dim">
                  Public Briefing Synopsis
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-dossier-muted">
                  {dossier.briefing}
                </p>
              </div>

              {dossier.objective && (
                <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
                  <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-glow">
                    Investigation Objective
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-dossier-text">
                    {dossier.objective}
                  </p>
                </div>
              )}

              <div>
                <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-dossier-dim">
                  Target Practice Indicators
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {practicedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-amber-dossier/30 bg-amber-dossier/10 px-2.5 py-0.5 font-mono text-[10px] text-amber-glow"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-dossier-dim">
                  Assist Mode
                </h3>
                <AssistModeSelector mode={assistMode} onChange={setAssistMode} />
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-dossier-border/70 bg-obsidian/50 px-3 py-2 text-[11px] text-dossier-dim">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>
                  Evidence items and Socratic hints unlock inside the 3D Investigation Room.
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-dossier-border pt-4">
              <button type="button" onClick={onClose} className="btn-secondary text-xs">
                Close
              </button>
              <button
                type="button"
                disabled={isStarting}
                onClick={() => onLaunch?.(dossier, assistMode)}
                className="btn-primary text-xs disabled:opacity-60"
              >
                {isStarting ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Launching...
                  </>
                ) : (
                  <>
                    Launch 3D Investigation Room
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
