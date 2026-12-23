import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Bookmark, Cpu, Eye, FlaskConical, Loader2, Sparkles } from 'lucide-react';

const FEATURED_DEMO_CASE_ID = '10000000-0000-4000-8000-000000000001';

const DIFFICULTY_STYLES = {
  Beginner: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  Intermediate: 'border-amber-dossier/40 bg-amber-dossier/10 text-amber-glow',
  Advanced: 'border-rose-500/30 bg-rose-500/10 text-rose-400',
};

function CategoryIcon({ category }) {
  if (category === 'Scientific Mystery') {
    return <FlaskConical className="h-4 w-4 text-amber-glow" />;
  }
  if (category === 'Digital Literacy') {
    return <Cpu className="h-4 w-4 text-amber-glow" />;
  }
  return <BookOpen className="h-4 w-4 text-amber-glow" />;
}

export default function CaseCard({
  dossier,
  onStart,
  onPreview,
  isStarting = false,
  bookmarked = false,
  onToggleBookmark,
  index = 0,
}) {
  const difficultyClass =
    DIFFICULTY_STYLES[dossier.difficulty] ?? 'border-dossier-border bg-obsidian text-dossier-muted';

  const shortId = dossier.id ? dossier.id.slice(-3).toUpperCase() : '000';
  const isFeaturedDemo =
    dossier.id === FEATURED_DEMO_CASE_ID ||
    dossier.title === 'The Missing Exhibition Artifact';

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.06, 0.3) }}
      className={`dossier-card flex h-full flex-col justify-between p-6 ${
        isFeaturedDemo ? 'border-amber-dossier/40' : ''
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 font-mono text-xs text-dossier-dim">
            <CategoryIcon category={dossier.category} />
            CASE-{shortId}
          </span>
          <div className="flex items-center gap-1.5">
            {isFeaturedDemo && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-dossier/40 bg-amber-dossier/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-glow">
                <Sparkles className="h-2.5 w-2.5" />
                Featured Demo
              </span>
            )}
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${difficultyClass}`}
            >
              {dossier.difficulty}
            </span>
            {onToggleBookmark && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBookmark(dossier.id);
                }}
                aria-label={bookmarked ? 'Remove case bookmark' : 'Save case for later'}
                title={bookmarked ? 'Saved for later' : 'Save for later'}
                className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors ${
                  bookmarked
                    ? 'border-amber-dossier/60 bg-amber-dossier/15 text-amber-glow'
                    : 'border-dossier-border bg-obsidian text-dossier-dim hover:text-dossier-text'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </div>

        <h3 className="mt-4 text-lg font-semibold text-dossier-text">{dossier.title}</h3>
        <p className="mt-1 font-mono text-xs text-amber-glow/90">{dossier.category}</p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-dossier-muted">
          {dossier.briefing}
        </p>

        {dossier.objective && (
          <div className="mt-4 rounded-lg border border-dossier-border bg-obsidian/70 p-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              Objective
            </span>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-dossier-muted">
              {dossier.objective}
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-dossier-border pt-4">
        <span className="font-mono text-[11px] uppercase tracking-wider text-dossier-dim">
          5 Evidence Items
        </span>
        <div className="flex items-center gap-2">
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(dossier)}
              className="btn-secondary px-2.5 py-2 text-xs"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview Dossier
            </button>
          )}
          <button
            type="button"
            onClick={() => onStart(dossier)}
            disabled={isStarting}
            className="btn-primary px-3.5 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-60"
          >
          {isStarting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Opening...
            </>
          ) : (
            <>
              Start Investigation
              <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
        </div>
      </div>
    </motion.article>
  );
}
