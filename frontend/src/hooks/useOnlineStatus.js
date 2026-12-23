import { useEffect, useState } from 'react';

export function readCaseCache(caseId) {
  if (!caseId) return null;
  try {
    const raw = localStorage.getItem(`casezero_cache_${caseId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writeCaseCache(caseId, payload) {
  if (!caseId || !payload) return;
  try {
    localStorage.setItem(
      `casezero_cache_${caseId}`,
      JSON.stringify({ ...payload, cachedAt: new Date().toISOString() }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function readPendingNote(investigationId) {
  if (!investigationId) return null;
  try {
    const raw = localStorage.getItem(`casezero_pending_notes_${investigationId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function writePendingNote(investigationId, noteText) {
  if (!investigationId) return;
  try {
    localStorage.setItem(
      `casezero_pending_notes_${investigationId}`,
      JSON.stringify({ noteText, queuedAt: new Date().toISOString() }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPendingNote(investigationId) {
  if (!investigationId) return;
  try {
    localStorage.removeItem(`casezero_pending_notes_${investigationId}`);
  } catch {
    // Ignore storage errors
  }
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
