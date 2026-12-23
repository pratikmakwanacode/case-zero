import { useEffect, useState } from 'react';
import { Award, Check, Loader2, Shield, Users } from 'lucide-react';
import {
  fetchCaseLeaderboard,
  fetchCases,
  updateLeaderboardOptIn,
} from '../services/api.js';

export default function CaseLeaderboard() {
  const [cases, setCases] = useState([]);
  const [selectedCaseId, setSelectedCaseId] = useState('10000000-0000-4000-8000-000000000001');
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  const [optIn, setOptIn] = useState(false);
  const [alias, setAlias] = useState('');
  const [savingOptIn, setSavingOptIn] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetchCases({ signal: controller.signal })
      .then((res) => {
        const list = res?.cases ?? [];
        setCases(list);
        if (list.length > 0) {
          setSelectedCaseId((prev) => (list.some((c) => c.id === prev) ? prev : list[0].id));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedCaseId) return undefined;
    const controller = new AbortController();
    setLoading(true);
    fetchCaseLeaderboard(selectedCaseId, controller.signal)
      .then((res) => setEntries(res?.leaderboard ?? []))
      .catch(() => setEntries([]))
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [selectedCaseId]);

  async function handleSaveOptIn(nextOptIn) {
    setSavingOptIn(true);
    setSavedMsg('');
    try {
      const updated = await updateLeaderboardOptIn({
        optIn: nextOptIn,
        publicAlias: alias.trim() || undefined,
      });
      setOptIn(Boolean(updated?.leaderboard_opt_in));
      if (updated?.public_alias) setAlias(updated.public_alias);
      setSavedMsg(nextOptIn ? 'Opted in with alias' : 'Opted out');
      // Refresh leaderboard
      const refreshed = await fetchCaseLeaderboard(selectedCaseId).catch(() => null);
      if (refreshed) setEntries(refreshed.leaderboard ?? []);
    } catch {
      setSavedMsg('Unable to update preference');
    } finally {
      setSavingOptIn(false);
    }
  }

  return (
    <section className="dossier-card mt-8 p-6 print:hidden">
      <div className="flex flex-col justify-between gap-4 border-b border-dossier-border pb-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2 text-amber-glow">
            <Users className="h-4 w-4" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em]">
              Opt-In Reasoning Craftsmanship Board
            </h2>
          </div>
          <p className="mt-1 text-xs text-dossier-muted">
            Anonymous aliases only — celebrates thorough evidence use and independent deduction, never intelligence claims.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            maxLength={28}
            placeholder="Public alias (optional)"
            className="rounded-lg border border-dossier-border bg-obsidian px-3 py-1.5 text-xs text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none"
          />
          <button
            type="button"
            disabled={savingOptIn}
            onClick={() => handleSaveOptIn(!optIn)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
              optIn
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-dossier-border bg-obsidian text-dossier-muted hover:border-amber-dossier/50 hover:text-dossier-text'
            }`}
          >
            {savingOptIn ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : optIn ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Shield className="h-3.5 w-3.5" />
            )}
            {optIn ? 'Opted In' : 'Opt In to Board'}
          </button>
          {savedMsg && <span className="font-mono text-[10px] text-amber-glow">{savedMsg}</span>}
        </div>
      </div>

      {cases.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {cases.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setSelectedCaseId(c.id)}
              className={`rounded-full px-3 py-1 font-mono text-[11px] transition-colors ${
                selectedCaseId === c.id
                  ? 'bg-amber-dossier text-obsidian font-semibold'
                  : 'border border-dossier-border bg-obsidian text-dossier-muted hover:text-dossier-text'
              }`}
            >
              {c.title}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 overflow-x-auto">
        {loading ? (
          <div className="flex items-center gap-2 py-6 font-mono text-xs text-dossier-dim">
            <Loader2 className="h-4 w-4 animate-spin text-amber-glow" />
            Loading opted-in runs...
          </div>
        ) : entries.length === 0 ? (
          <p className="py-6 text-xs text-dossier-dim">
            No opted-in runs recorded for this case yet. Complete the case and opt in with an alias to appear here.
          </p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-dossier-border font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Alias</th>
                <th className="py-2 pr-3">Total Score</th>
                <th className="py-2 pr-3">Evidence</th>
                <th className="py-2 pr-3">Reasoning</th>
                <th className="py-2">Hints Used</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((row, idx) => (
                <tr key={`${row.alias}-${idx}`} className="border-b border-dossier-border/50">
                  <td className="py-2.5 pr-3 font-mono text-amber-glow">
                    {idx === 0 ? <Award className="inline h-3.5 w-3.5" /> : idx + 1}
                  </td>
                  <td className="py-2.5 pr-3 font-medium text-dossier-text">{row.alias}</td>
                  <td className="py-2.5 pr-3 font-mono font-semibold text-amber-glow">
                    {row.total_score}/100
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-dossier-muted">{row.evidence_score}</td>
                  <td className="py-2.5 pr-3 font-mono text-dossier-muted">{row.reasoning_score}</td>
                  <td className="py-2.5 font-mono text-dossier-muted">{row.hints_used}/3</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
