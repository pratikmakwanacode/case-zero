import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Flame, GitBranch, Sparkles } from 'lucide-react';

const STREAK_KEY = 'casezero_daily_streak';

const DAILY_PUZZLES = [
  {
    id: 'daily-phish-1',
    title: 'The Urgent Payroll Reset',
    category: 'Digital Literacy',
    clues: [
      { id: 'c1', label: 'CL-01 • Email Header', text: 'Sender domain reads "payrol1-support.com" (with a numeral 1).' },
      { id: 'c2', label: 'CL-02 • HR Notice', text: 'Internal HR confirmed no payroll domain changes this quarter.' },
      { id: 'c3', label: 'CL-03 • Login Timestamp', text: 'Message arrived at 03:14 AM UTC from an external relay.' },
    ],
    options: [
      'Legitimate HR password reset',
      'Lookalike phishing attempt using typosquatting (CL-01 contradicts CL-02)',
      'Scheduled IT maintenance alert',
    ],
    correctIndex: 1,
    explanation: 'CL-01 ("payrol1-support.com") directly contradicts official HR policy in CL-02.',
  },
  {
    id: 'daily-time-2',
    title: 'The Backdoor Badge Anomaly',
    category: 'Logical Mystery',
    clues: [
      { id: 'c1', label: 'CL-01 • Access Log', text: 'Badge #402 unlocked the vault at 21:10.' },
      { id: 'c2', label: 'CL-02 • Cafeteria Receipt', text: 'Badge #402 owner paid by card at 21:11 across campus.' },
      { id: 'c3', label: 'CL-03 • Camera Still', text: 'Vault hallway shows a hooded figure wearing a visitor lanyard.' },
    ],
    options: [
      'Badge #402 was cloned or borrowed before 21:10 (CL-01 contradicts CL-02)',
      'The cafeteria clock is 2 hours fast',
      'The vault door malfunctioned on its own',
    ],
    correctIndex: 0,
    explanation: 'One person cannot be in two buildings 1 minute apart; CL-01 + CL-02 point to badge misuse.',
  },
];

export function readDailyStreak() {
  try {
    const raw = JSON.parse(localStorage.getItem(STREAK_KEY) || '{}');
    return {
      current_streak: Number(raw.current_streak) || 0,
      best_streak: Number(raw.best_streak) || 0,
      last_completed_date: raw.last_completed_date || null,
    };
  } catch {
    return { current_streak: 0, best_streak: 0, last_completed_date: null };
  }
}

export default function DailyCase() {
  const todayUtc = new Date().toISOString().slice(0, 10);
  const puzzleIndex =
    todayUtc.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % DAILY_PUZZLES.length;
  const puzzle = DAILY_PUZZLES[puzzleIndex];

  const [streak, setStreak] = useState(() => readDailyStreak());
  const [linkedPair, setLinkedPair] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(null);

  const isSolvedToday = streak.last_completed_date === todayUtc;

  function handleSelectAnswer(idx) {
    setSelectedIdx(idx);
    if (idx === puzzle.correctIndex && !isSolvedToday) {
      const nextCurrent = streak.current_streak + 1;
      const nextBest = Math.max(streak.best_streak, nextCurrent);
      const updated = {
        current_streak: nextCurrent,
        best_streak: nextBest,
        last_completed_date: todayUtc,
      };
      setStreak(updated);
      try {
        localStorage.setItem(STREAK_KEY, JSON.stringify(updated));
        window.dispatchEvent(new Event('casezero:streak-updated'));
      } catch {
        // Ignore storage errors
      }
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-dossier-muted hover:text-dossier-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Dashboard
        </Link>

        <div className="inline-flex items-center gap-2 rounded-full border border-amber-dossier/40 bg-amber-dossier/15 px-3 py-1 font-mono text-xs text-amber-glow">
          <Flame className="h-3.5 w-3.5" />
          Streak: {streak.current_streak}d (Best: {streak.best_streak}d)
        </div>
      </div>

      <div className="dossier-card p-6 sm:p-8">
        <span className="case-badge mb-3">
          <Sparkles className="h-3.5 w-3.5" />
          3-Minute Daily Micro-Case • {todayUtc}
        </span>
        <h1 className="text-2xl font-bold text-dossier-text">{puzzle.title}</h1>
        <p className="mt-1 font-mono text-xs text-amber-glow">{puzzle.category}</p>

        <div className="mt-6 space-y-3">
          {puzzle.clues.map((clue) => (
            <div key={clue.id} className="rounded-lg border border-dossier-border bg-obsidian p-3.5">
              <span className="font-mono text-[10px] font-semibold text-amber-glow">
                {clue.label}
              </span>
              <p className="mt-1 text-xs text-dossier-text">{clue.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-between rounded-lg border border-dossier-border bg-obsidian/60 px-4 py-3">
          <span className="text-xs text-dossier-muted">
            Step 1: Link the contradicting clues (CL-01 ↔ CL-02)
          </span>
          <button
            type="button"
            onClick={() => setLinkedPair(true)}
            className={`btn-secondary px-3 py-1.5 text-xs ${
              linkedPair ? 'border-emerald-500/50 text-emerald-300' : ''
            }`}
          >
            <GitBranch className="h-3.5 w-3.5" />
            {linkedPair ? 'Contradiction Linked' : 'Link CL-01 ↔ CL-02'}
          </button>
        </div>

        <div className="mt-6 space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-dossier-muted">
            Step 2: Select Final Verdict
          </p>
          {puzzle.options.map((opt, idx) => {
            const chosen = selectedIdx === idx;
            const correct = idx === puzzle.correctIndex;
            return (
              <button
                key={opt}
                type="button"
                disabled={selectedIdx !== null}
                onClick={() => handleSelectAnswer(idx)}
                className={`block w-full rounded-lg border px-4 py-3 text-left text-xs transition-colors ${
                  selectedIdx !== null
                    ? correct
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
                      : chosen
                        ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                        : 'border-dossier-border bg-obsidian/50 text-dossier-dim'
                    : 'border-dossier-border bg-obsidian text-dossier-text hover:border-amber-dossier/60'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {selectedIdx !== null && (
          <div className="mt-5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-200">
            <div className="mb-1 flex items-center gap-1.5 font-mono font-semibold uppercase">
              <CheckCircle2 className="h-4 w-4" />
              {selectedIdx === puzzle.correctIndex ? 'Daily Case Solved!' : 'Debrief'}
            </div>
            <p>{puzzle.explanation}</p>
          </div>
        )}
      </div>
    </div>
  );
}
