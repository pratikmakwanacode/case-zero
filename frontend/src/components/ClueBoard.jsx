import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  GitBranch,
  Link2,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getEvidenceCode } from './EvidenceCard.jsx';

export default function ClueBoard({
  evidence = [],
  connections = [],
  assistMode = 'standard',
  onConnect,
  onDelete,
  isSaving = false,
  deletingId = null,
}) {
  const [evidenceAId, setEvidenceAId] = useState('');
  const [evidenceBId, setEvidenceBId] = useState('');
  const [userLabel, setUserLabel] = useState('');
  const [formError, setFormError] = useState('');

  const evidenceMap = useMemo(() => {
    const map = new Map();
    evidence.forEach((item, index) => {
      map.set(item.id, { item, code: getEvidenceCode(item, index) });
    });
    return map;
  }, [evidence]);

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    if (!evidenceAId || !evidenceBId) {
      setFormError('Select both Evidence A and Evidence B to create a link.');
      return;
    }

    if (evidenceAId === evidenceBId) {
      setFormError('Select two different evidence items to connect.');
      return;
    }

    const cleanLabel = userLabel.trim();
    if (!cleanLabel) {
      setFormError('Enter a short relationship label (e.g., "Contradicts timeline").');
      return;
    }

    try {
      await onConnect({
        evidenceAId,
        evidenceBId,
        userLabel: cleanLabel,
      });
      setUserLabel('');
      setEvidenceAId('');
      setEvidenceBId('');
    } catch (err) {
      setFormError(err.message ?? 'Could not save clue connection.');
    }
  }

  return (
    <div className="space-y-6">
      {/* Connection Builder */}
      <form onSubmit={handleSubmit} className="dossier-card p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-amber-glow" />
            <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
              Link Two Clues
            </h3>
          </div>
          <span className="font-mono text-[10px] text-dossier-dim">2D BOARD</span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label
              htmlFor="clue-evidence-a"
              className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-dim"
            >
              Evidence A
            </label>
            <select
              id="clue-evidence-a"
              value={evidenceAId}
              onChange={(e) => setEvidenceAId(e.target.value)}
              className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2.5 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
            >
              <option value="">Select first artifact...</option>
              {evidence.map((item, idx) => (
                <option key={item.id} value={item.id}>
                  {getEvidenceCode(item, idx)} — {item.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="clue-evidence-b"
              className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-dim"
            >
              Evidence B
            </label>
            <select
              id="clue-evidence-b"
              value={evidenceBId}
              onChange={(e) => setEvidenceBId(e.target.value)}
              className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2.5 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
            >
              <option value="">Select second artifact...</option>
              {evidence.map((item, idx) => (
                <option key={item.id} value={item.id}>
                  {getEvidenceCode(item, idx)} — {item.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="clue-relationship-label"
              className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-dim"
            >
              Relationship Label
            </label>
            <input
              id="clue-relationship-label"
              type="text"
              maxLength={80}
              value={userLabel}
              onChange={(e) => setUserLabel(e.target.value)}
              placeholder='e.g., "Contradicts timeline" or "Confirms location"'
              className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2.5 text-xs text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isSaving || evidence.length < 2}
            className="btn-primary shrink-0 px-4 py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                Connect Clues
              </>
            )}
          </button>
        </div>

        {formError && (
          <div className="mt-3 flex items-center gap-2 text-xs text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{formError}</span>
          </div>
        )}
      </form>

      {/* Saved Connections */}
      <div className="dossier-card bg-grid-subtle p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Active Clue Links
          </h3>
          <span className="font-mono text-[11px] text-amber-glow">
            {connections.length} {connections.length === 1 ? 'LINK' : 'LINKS'}
          </span>
        </div>

        {connections.length === 0 ? (
          <div className="rounded-lg border border-dashed border-dossier-border bg-obsidian/70 p-8 text-center">
            <GitBranch className="mx-auto h-6 w-6 text-dossier-dim" />
            <p className="mt-2 text-sm font-medium text-dossier-text">No clues connected yet</p>
            <p className="mt-1 text-xs text-dossier-muted">
              Pair two pieces of evidence above and label how they support or contradict each other.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {connections.map((conn) => {
              const source = evidenceMap.get(conn.evidence_a_id);
              const target = evidenceMap.get(conn.evidence_b_id);
              const isDeleting = deletingId === conn.id;

              return (
                <motion.div
                  key={conn.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col gap-3 rounded-xl border border-dossier-border bg-obsidian/95 p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                    {/* Node A */}
                    <div className="min-w-0 flex-1 rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2">
                      <span className="font-mono text-[10px] font-semibold text-amber-glow">
                        {source?.code ?? 'EV-?'}
                      </span>
                      <p className="truncate text-xs font-medium text-dossier-text">
                        {source?.item?.title ?? 'Evidence A'}
                      </p>
                    </div>

                    {/* Edge Label */}
                    <div className="flex shrink-0 flex-col items-center justify-center gap-1">
                      <div className="flex items-center justify-center gap-1.5">
                        <div className="hidden h-px w-4 bg-amber-dossier/60 sm:block" />
                        <span className="inline-flex max-w-[200px] items-center gap-1 rounded-full border border-amber-dossier/40 bg-amber-dossier/10 px-2.5 py-1 text-center font-mono text-[10px] font-medium text-amber-glow">
                          <span className="truncate">{conn.user_label || 'Linked'}</span>
                          <ArrowRight className="h-3 w-3 shrink-0" />
                        </span>
                        <div className="hidden h-px w-4 bg-amber-dossier/60 sm:block" />
                      </div>
                      {conn.signal === 'interesting_link' && assistMode !== 'expert' && (
                        <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-glow animate-pulse">
                          <Sparkles className="h-2.5 w-2.5" />
                          Worth examining closely
                        </span>
                      )}
                      {(/contradict/i.test(conn.user_label || '') || conn.signal === 'interesting_link') && (
                        <input
                          type="text"
                          defaultValue={(() => {
                            try {
                              return localStorage.getItem(`casezero_link_note_${conn.id}`) || '';
                            } catch {
                              return '';
                            }
                          })()}
                          onChange={(e) => {
                            try {
                              localStorage.setItem(`casezero_link_note_${conn.id}`, e.target.value);
                            } catch {
                              // Ignore storage errors
                            }
                          }}
                          placeholder="Add hypothesis note..."
                          className="mt-1 w-44 rounded border border-dossier-border bg-obsidian px-2 py-1 text-[10px] text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none"
                        />
                      )}
                    </div>

                    {/* Node B */}
                    <div className="min-w-0 flex-1 rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2">
                      <span className="font-mono text-[10px] font-semibold text-amber-glow">
                        {target?.code ?? 'EV-?'}
                      </span>
                      <p className="truncate text-xs font-medium text-dossier-text">
                        {target?.item?.title ?? 'Evidence B'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDelete(conn.id)}
                    disabled={isDeleting}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2 text-xs text-dossier-muted transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Delete clue connection"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span className="lg:hidden">Remove Link</span>
                  </button>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
