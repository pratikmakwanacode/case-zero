import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  Clock,
  Database,
  Eye,
  FileText,
  Image as ImageIcon,
  Mail,
  MessageSquareQuote,
  ScrollText,
  Terminal,
  X,
} from 'lucide-react';
import EvidenceAnnotationBox from './EvidenceAnnotationBox.jsx';
import EvidenceEnvelope from './EvidenceEnvelope.jsx';

export function getEvidenceCode(item, fallbackIndex = 0) {
  const num = Number.isInteger(item?.display_order) && item.display_order > 0
    ? item.display_order
    : fallbackIndex + 1;
  return `EV-${String(num).padStart(2, '0')}`;
}

export function EvidenceTypeIcon({ type, className = 'h-4 w-4' }) {
  switch (type) {
    case 'log':
      return <Terminal className={className} />;
    case 'email':
      return <Mail className={className} />;
    case 'statement':
    case 'transcript':
      return <MessageSquareQuote className={className} />;
    case 'data':
      return <Database className={className} />;
    case 'timeline':
      return <Clock className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'report':
    case 'record':
      return <ScrollText className={className} />;
    case 'document':
    default:
      return <FileText className={className} />;
  }
}

export default function EvidenceCard({
  item,
  index = 0,
  viewed = false,
  relevant = false,
  locked = false,
  onInspect,
}) {
  const code = getEvidenceCode(item, index);
  const typeLabel = (item.evidence_type ?? 'document').toUpperCase();

  if (locked) {
    return <EvidenceEnvelope title={`${code} • ${item.title}`} locked />;
  }

  return (
    <motion.button
      type="button"
      onClick={() => onInspect(item)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
      className={`dossier-card group flex h-full w-full flex-col justify-between p-4 text-left transition-all ${
        relevant
          ? 'border-amber-dossier/60 bg-amber-dossier/[0.06] hover:border-amber-glow'
          : 'hover:border-dossier-borderHover'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded border border-dossier-border bg-obsidian px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-glow">
            <EvidenceTypeIcon type={item.evidence_type} className="h-3.5 w-3.5" />
            {code}
          </span>
          <span className="font-mono text-[10px] tracking-wider text-dossier-dim">{typeLabel}</span>
        </div>

        <h3 className="mt-3 text-sm font-semibold leading-snug text-dossier-text transition-colors group-hover:text-amber-glow">
          {item.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-dossier-muted">
          {item.content}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-dossier-border/80 pt-3">
        <div className="flex items-center gap-2">
          {viewed ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
              <Eye className="h-3 w-3" />
              Viewed
            </span>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              Unread
            </span>
          )}

          {relevant && (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-amber-glow">
              <BookmarkCheck className="h-3 w-3" />
              Relevant
            </span>
          )}
        </div>

        <span className="font-mono text-[10px] text-dossier-dim transition-colors group-hover:text-dossier-text">
          Inspect →
        </span>
      </div>
    </motion.button>
  );
}

export function EvidenceInspectorModal({
  item,
  index = 0,
  relevant = false,
  annotationText = '',
  onToggleRelevant,
  onSaveAnnotation,
  onOpenLogViewer,
  onClose,
}) {
  const isMonospaceContent = ['log', 'data', 'email'].includes(item?.evidence_type);

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="evidence-inspector-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            key={item.id}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="evidence-inspector-title"
            className="dossier-card flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden border-dossier-borderHover bg-obsidian-surface"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-dossier-border px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="case-badge">
                    <EvidenceTypeIcon type={item.evidence_type} className="h-3.5 w-3.5" />
                    {getEvidenceCode(item, index)}
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-wider text-dossier-dim">
                    {item.evidence_type}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                    <Eye className="h-3 w-3" />
                    Viewed
                  </span>
                </div>
                <h2
                  id="evidence-inspector-title"
                  className="mt-3 text-lg font-semibold text-dossier-text"
                >
                  {item.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-dossier-border text-dossier-muted transition-colors hover:border-dossier-borderHover hover:text-dossier-text"
                aria-label="Close evidence inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-6 py-5">
              {item?.evidence_type === 'log' && onOpenLogViewer && (
                <button
                  type="button"
                  onClick={() => onOpenLogViewer(item)}
                  className="btn-secondary mb-3 w-full justify-center py-2 text-xs text-amber-glow"
                >
                  <Terminal className="h-3.5 w-3.5" />
                  Open Forensic Log Viewer
                </button>
              )}

              <div
                className={`whitespace-pre-wrap rounded-lg border border-dossier-border bg-obsidian p-4 text-sm leading-relaxed text-dossier-text ${
                  isMonospaceContent ? 'font-mono text-[13px]' : 'font-sans'
                }`}
              >
                {item.content}
              </div>

              {onSaveAnnotation && (
                <EvidenceAnnotationBox
                  evidenceId={item.id}
                  annotationText={annotationText}
                  isKeyClue={relevant}
                  onSaveAnnotation={onSaveAnnotation}
                />
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dossier-border bg-obsidian/50 px-6 py-4">
              <button
                type="button"
                onClick={() => onToggleRelevant(item.id)}
                className={
                  relevant
                    ? 'inline-flex items-center gap-2 rounded-lg border border-amber-dossier/60 bg-amber-dossier/15 px-4 py-2 text-xs font-semibold text-amber-glow transition-colors hover:bg-amber-dossier/25'
                    : 'btn-secondary px-4 py-2 text-xs'
                }
              >
                {relevant ? (
                  <>
                    <BookmarkCheck className="h-4 w-4" />
                    Marked as Relevant
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    Mark as Relevant
                  </>
                )}
              </button>

              <button type="button" onClick={onClose} className="btn-primary px-4 py-2 text-xs">
                Close Inspector
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
