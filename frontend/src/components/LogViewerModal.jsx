import { useMemo, useState } from 'react';
import { Pin, Search, Terminal, X } from 'lucide-react';

function parseLogEntries(content = '') {
  const raw = String(content ?? '').trim();
  if (!raw) return [];

  // Try JSON array first
  if (raw.startsWith('[') || raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw);
      const arr = Array.isArray(parsed) ? parsed : [parsed];
      return arr.map((item, idx) => ({
        id: idx + 1,
        timestamp: item.timestamp || item.time || `Line ${idx + 1}`,
        severity: String(item.severity || item.level || 'INFO').toUpperCase(),
        message: item.message || item.event || JSON.stringify(item),
      }));
    } catch {
      // Fallback to line parsing
    }
  }

  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => {
      const upper = line.toUpperCase();
      const severity = upper.includes('ALERT') || upper.includes('ERROR') || upper.includes('DENIED')
        ? 'ALERT'
        : upper.includes('WARN') || upper.includes('OVERRIDE') || upper.includes('MISMATCH')
          ? 'WARN'
          : 'INFO';
      const timeMatch = line.match(/\b\d{1,2}:\d{2}(?::\d{2})?(?:\s?[AP]M)?\b/i);
      return {
        id: idx + 1,
        timestamp: timeMatch ? timeMatch[0] : `L${String(idx + 1).padStart(2, '0')}`,
        severity,
        message: line,
      };
    });
}

const SEVERITY_BADGE = {
  INFO: 'border-slate-600/50 bg-slate-800/70 text-slate-300',
  WARN: 'border-amber-dossier/50 bg-amber-dossier/15 text-amber-glow',
  ALERT: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
};

export default function LogViewerModal({ item, onPinLine, onClose }) {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [timeFilter, setTimeFilter] = useState('');
  const [pinnedIds, setPinnedIds] = useState(() => new Set());

  const entries = useMemo(() => parseLogEntries(item?.content), [item?.content]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const tq = timeFilter.trim().toLowerCase();
    return entries.filter((entry) => {
      if (severityFilter !== 'ALL' && entry.severity !== severityFilter) return false;
      if (q && !entry.message.toLowerCase().includes(q)) return false;
      if (tq && !entry.timestamp.toLowerCase().includes(tq)) return false;
      return true;
    });
  }, [entries, search, severityFilter, timeFilter]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Forensic Log Viewer for ${item.title}`}
        className="dossier-card flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden bg-obsidian-surface"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-dossier-border px-5 py-4">
          <div className="flex items-center gap-2 text-amber-glow">
            <Terminal className="h-4 w-4" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider">
              Forensic Log Viewer // {item.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close log viewer"
            className="rounded-lg border border-dossier-border p-1.5 text-dossier-muted hover:text-dossier-text"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Filter Controls */}
        <div className="grid gap-2 border-b border-dossier-border bg-obsidian/70 px-5 py-3 sm:grid-cols-12">
          <div className="relative sm:col-span-5">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-dossier-dim" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search log payload..."
              className="w-full rounded-lg border border-dossier-border bg-obsidian py-1.5 pl-8 pr-3 font-mono text-xs text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            placeholder="Timestamp (e.g. 21:15)"
            className="rounded-lg border border-dossier-border bg-obsidian px-3 py-1.5 font-mono text-xs text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none sm:col-span-3"
          />
          <div className="flex items-center gap-1 sm:col-span-4">
            {['ALL', 'INFO', 'WARN', 'ALERT'].map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`rounded px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                  severityFilter === sev
                    ? 'bg-amber-dossier text-obsidian'
                    : 'border border-dossier-border bg-obsidian text-dossier-muted hover:text-dossier-text'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        {/* Log Lines */}
        <div className="flex-1 space-y-1.5 overflow-y-auto p-4 font-mono text-xs">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-dossier-dim">No matching log lines.</p>
          ) : (
            filtered.map((entry) => {
              const isPinned = pinnedIds.has(entry.id);
              return (
                <div
                  key={entry.id}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-dossier-border/70 bg-obsidian px-3 py-2 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-[10px] text-dossier-dim">{entry.timestamp}</span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold ${
                        SEVERITY_BADGE[entry.severity] ?? SEVERITY_BADGE.INFO
                      }`}
                    >
                      {entry.severity}
                    </span>
                    <span className="break-all text-dossier-text">{entry.message}</span>
                  </div>

                  {onPinLine && (
                    <button
                      type="button"
                      onClick={() => {
                        setPinnedIds((prev) => new Set(prev).add(entry.id));
                        onPinLine(`[${entry.timestamp} ${entry.severity}] ${entry.message}`);
                      }}
                      className={`inline-flex shrink-0 items-center gap-1 rounded border px-2 py-1 text-[10px] transition-colors ${
                        isPinned
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          : 'border-dossier-border text-amber-glow hover:border-amber-dossier/60'
                      }`}
                    >
                      <Pin className="h-3 w-3" />
                      {isPinned ? 'Pinned' : 'Pin Log Line'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
