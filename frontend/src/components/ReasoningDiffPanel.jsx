import { useMemo } from 'react';
import { CheckCircle2, Compass, GitBranch, Sparkles } from 'lucide-react';
import { getEvidenceCode } from './EvidenceCard.jsx';

function pairKey(a, b) {
  return [a, b].sort().join('::');
}

export default function ReasoningDiffPanel({
  evidence = [],
  canonicalLinks = [],
  userConnections = [],
}) {
  const evidenceLookup = useMemo(() => {
    const map = new Map();
    evidence.forEach((item, idx) => {
      map.set(item.id, {
        code: getEvidenceCode(item, idx),
        title: item.title,
      });
    });
    return map;
  }, [evidence]);

  const { matched, missed, extra } = useMemo(() => {
    const canonicalByPair = new Map();
    for (const link of canonicalLinks) {
      canonicalByPair.set(pairKey(link.source_evidence_id, link.target_evidence_id), link);
    }

    const userByPair = new Map();
    for (const conn of userConnections) {
      userByPair.set(pairKey(conn.evidence_a_id, conn.evidence_b_id), conn);
    }

    const matchedList = [];
    const missedList = [];
    const extraList = [];

    for (const [key, canonical] of canonicalByPair.entries()) {
      const userConn = userByPair.get(key);
      if (userConn) {
        matchedList.push({ canonical, userConn });
      } else {
        missedList.push(canonical);
      }
    }

    for (const [key, userConn] of userByPair.entries()) {
      if (!canonicalByPair.has(key)) {
        extraList.push(userConn);
      }
    }

    return { matched: matchedList, missed: missedList, extra: extraList };
  }, [canonicalLinks, userConnections]);

  if (canonicalLinks.length === 0 && userConnections.length === 0) {
    return null;
  }

  const labelFor = (id) => {
    const info = evidenceLookup.get(id);
    return info ? `${info.code} (${info.title})` : 'Evidence';
  };

  return (
    <section className="dossier-card space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dossier-border pb-3">
        <div className="flex items-center gap-2">
          <GitBranch className="h-4 w-4 text-amber-glow" />
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Reasoning Graph Comparison
          </h2>
        </div>
        <span className="font-mono text-[10px] text-dossier-dim">
          {matched.length} MATCHED • {missed.length} PATTERNS TO WATCH
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Matched Connections */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.05] p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Matched ({matched.length})
            </span>
          </div>
          {matched.length === 0 ? (
            <p className="text-xs text-dossier-dim">No overlapping clue links yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {matched.map(({ canonical, userConn }) => (
                <li
                  key={canonical.id}
                  className="rounded-lg border border-emerald-500/20 bg-obsidian/80 p-2.5"
                >
                  <p className="font-medium text-dossier-text">
                    {labelFor(canonical.source_evidence_id)} ↔{' '}
                    {labelFor(canonical.target_evidence_id)}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-emerald-300">
                    Your label: &ldquo;{userConn.user_label || 'Linked'}&rdquo;
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Missed Key Connections */}
        <div className="rounded-xl border border-amber-dossier/40 bg-amber-dossier/[0.05] p-4">
          <div className="mb-1 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-glow">
              <Compass className="h-3.5 w-3.5" />
              Missed Key Links ({missed.length})
            </span>
          </div>
          <p className="mb-3 text-[11px] text-dossier-dim">
            Patterns to watch for next time.
          </p>
          {missed.length === 0 ? (
            <p className="text-xs text-emerald-300">You spotted every canonical clue link!</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {missed.map((link) => (
                <li
                  key={link.id}
                  className="rounded-lg border border-amber-dossier/25 bg-obsidian/80 p-2.5"
                >
                  <p className="font-medium text-dossier-text">
                    {labelFor(link.source_evidence_id)} ↔ {labelFor(link.target_evidence_id)}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-amber-glow">
                    {link.relationship_type.replaceAll('_', ' ')}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Extra / Unverified Links */}
        <div className="rounded-xl border border-dossier-border bg-obsidian/70 p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-dossier-muted">
              <Sparkles className="h-3.5 w-3.5" />
              Extra Explored ({extra.length})
            </span>
          </div>
          {extra.length === 0 ? (
            <p className="text-xs text-dossier-dim">No extra exploratory links recorded.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {extra.map((conn) => (
                <li
                  key={conn.id}
                  className="rounded-lg border border-dossier-border bg-obsidian-surface p-2.5"
                >
                  <p className="font-medium text-dossier-text">
                    {labelFor(conn.evidence_a_id)} ↔ {labelFor(conn.evidence_b_id)}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-dossier-dim">
                    {conn.user_label || 'Exploratory link'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
