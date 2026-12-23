import { AnimatePresence, motion } from 'framer-motion';
import { Eye, X } from 'lucide-react';
import { EvidenceTypeIcon, getEvidenceCode } from '../EvidenceCard.jsx';
import EvidenceAnnotationBox from '../EvidenceAnnotationBox.jsx';

export default function InspectionOverlay({
  item,
  index = 0,
  isKeyClue = false,
  annotationText = '',
  onSaveAnnotation,
  onClose,
}) {
  return (
    <AnimatePresence>
      {item && (
        <motion.aside
          key={item.id}
          initial={{ opacity: 0, x: -16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="false"
          aria-label="3D Evidence Zoom Inspection Drawer"
          className="absolute left-3 top-14 z-20 flex max-h-[420px] w-[340px] max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-xl border border-amber-dossier/50 bg-obsidian/92 shadow-dossier backdrop-blur-md"
        >
          <div className="flex items-start justify-between gap-2 border-b border-dossier-border px-4 py-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="case-badge">
                  <EvidenceTypeIcon type={item.evidence_type} className="h-3 w-3" />
                  {getEvidenceCode(item, index)}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-400">
                  <Eye className="h-3 w-3" />
                  Viewed
                </span>
              </div>
              <h3 className="mt-2 text-sm font-semibold text-dossier-text">{item.title}</h3>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close 3D inspection drawer"
              className="rounded border border-dossier-border p-1 text-dossier-muted hover:text-dossier-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="overflow-y-auto p-4">
            <div className="whitespace-pre-wrap rounded-lg border border-dossier-border bg-obsidian-surface/90 p-3 font-mono text-xs leading-relaxed text-dossier-text">
              {item.content}
            </div>

            <EvidenceAnnotationBox
              evidenceId={item.id}
              annotationText={annotationText}
              isKeyClue={isKeyClue}
              onSaveAnnotation={onSaveAnnotation}
            />

            <div className="mt-3 flex items-center justify-between border-t border-dossier-border pt-2.5 font-mono text-[10px] text-dossier-dim">
              <span>
                Press <kbd className="rounded border border-dossier-border bg-obsidian-surface px-1 py-0.5 text-amber-glow">Esc</kbd> to step back
              </span>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
