import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, FileSearch, GitBranch, Sparkles, X } from 'lucide-react';

export const TOUR_STORAGE_KEY = 'casezero_tour_done';

const TOUR_STEPS = [
  {
    step: 1,
    icon: FileSearch,
    title: 'Step 1 — Inspect Evidence',
    description:
      'Click any 3D object, pinned wall card, or 2D Evidence Card to read the full record and mark key clues as Relevant.',
  },
  {
    step: 2,
    icon: GitBranch,
    title: 'Step 2 — Connect Clues',
    description:
      'Open the Clue Board to link two pieces of evidence and label how they support or contradict each other.',
  },
  {
    step: 3,
    icon: Sparkles,
    title: 'Step 3 — Ask the AI Mentor',
    description:
      'Click the Holographic Mentor (or press M) when stuck. It gives progressive Socratic hints — never direct spoilers.',
  },
];

export function isTourDone() {
  try {
    return localStorage.getItem(TOUR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markTourDone() {
  try {
    localStorage.setItem(TOUR_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage quota errors
  }
}

export default function OnboardingTour({ open, onClose }) {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const current = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  const Icon = current.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  function finishTour() {
    markTourDone();
    setStepIndex(0);
    onClose?.();
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.2 }}
        role="dialog"
        aria-modal="false"
        aria-label="Investigator onboarding tour"
        className="fixed bottom-5 right-5 z-40 w-[340px] max-w-[calc(100vw-2.5rem)] rounded-2xl border border-amber-dossier/50 bg-obsidian/95 p-5 shadow-dossier backdrop-blur-md"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-dossier/40 bg-amber-dossier/15 text-amber-glow">
              <Icon className="h-4 w-4" />
            </div>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-glow">
              Quick Guide • {current.step}/{TOUR_STEPS.length}
            </span>
          </div>

          <button
            type="button"
            onClick={finishTour}
            aria-label="Close onboarding tour"
            className="rounded p-1 text-dossier-dim transition-colors hover:text-dossier-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h3 className="mt-3 text-sm font-semibold text-dossier-text">{current.title}</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-dossier-muted">{current.description}</p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-dossier-border pt-3">
          <button
            type="button"
            onClick={finishTour}
            className="font-mono text-[11px] text-dossier-dim transition-colors hover:text-dossier-text"
          >
            Skip Tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                className="btn-secondary px-2.5 py-1.5 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  finishTour();
                } else {
                  setStepIndex((i) => Math.min(TOUR_STEPS.length - 1, i + 1));
                }
              }}
              className="btn-primary px-3 py-1.5 text-xs"
            >
              {isLast ? 'Got It' : 'Next'}
              {!isLast && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
