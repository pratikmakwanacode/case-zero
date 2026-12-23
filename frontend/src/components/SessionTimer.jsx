import { useEffect, useState } from 'react';
import { Clock, EyeOff, Pause, Play } from 'lucide-react';

export function readSessionTimerSeconds(investigationId) {
  if (!investigationId) return 0;
  try {
    const raw = localStorage.getItem(`casezero_timer_${investigationId}`);
    if (!raw) return 0;
    const parsed = JSON.parse(raw);
    return Number(parsed?.elapsedSeconds) || 0;
  } catch {
    return 0;
  }
}

function formatDuration(totalSeconds) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const secs = String(totalSeconds % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function SessionTimer({ investigationId }) {
  const storageKey = investigationId ? `casezero_timer_${investigationId}` : null;

  const [visible, setVisible] = useState(() => {
    if (!storageKey) return false;
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || 'null');
      return Boolean(parsed?.visible);
    } catch {
      return false;
    }
  });

  const [running, setRunning] = useState(() => {
    if (!storageKey) return false;
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || 'null');
      return Boolean(parsed?.running);
    } catch {
      return false;
    }
  });

  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    readSessionTimerSeconds(investigationId),
  );

  useEffect(() => {
    if (!storageKey) return;
    try {
      const parsed = JSON.parse(localStorage.getItem(storageKey) || 'null');
      if (parsed) {
        setElapsedSeconds(Number(parsed.elapsedSeconds) || 0);
        setVisible(Boolean(parsed.visible));
        setRunning(Boolean(parsed.running));
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ elapsedSeconds, running, visible }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, elapsedSeconds, running, visible]);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  if (!visible) {
    return (
      <button
        type="button"
        onClick={() => {
          setVisible(true);
          setRunning(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dossier-border bg-obsidian-surface px-2.5 py-1.5 font-mono text-[11px] text-dossier-muted transition-colors hover:border-dossier-borderHover hover:text-dossier-text"
        title="Enable relaxed count-up focus timer"
      >
        <Clock className="h-3.5 w-3.5 text-amber-glow" />
        Focus Timer
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-dossier/40 bg-obsidian-surface px-2.5 py-1 font-mono text-[11px]">
      <Clock className="h-3.5 w-3.5 text-amber-glow" />
      <span className="min-w-[44px] text-dossier-text" aria-label="Elapsed investigation time">
        {formatDuration(elapsedSeconds)}
      </span>
      <button
        type="button"
        onClick={() => setRunning((prev) => !prev)}
        aria-label={running ? 'Pause focus timer' : 'Resume focus timer'}
        title={running ? 'Pause' : 'Resume'}
        className="rounded p-1 text-amber-glow hover:bg-amber-dossier/15"
      >
        {running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
      </button>
      <button
        type="button"
        onClick={() => {
          setRunning(false);
          setVisible(false);
        }}
        aria-label="Hide focus timer"
        title="Hide timer"
        className="rounded p-1 text-dossier-dim hover:text-dossier-text"
      >
        <EyeOff className="h-3 w-3" />
      </button>
    </div>
  );
}
