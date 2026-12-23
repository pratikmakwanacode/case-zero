import { useEffect } from 'react';

function isTypingTarget(target) {
  if (!target) return false;
  const tagName = target.tagName?.toLowerCase();
  return (
    tagName === 'input' ||
    tagName === 'textarea' ||
    tagName === 'select' ||
    target.isContentEditable
  );
}

export function useInvestigationShortcuts({
  enabled = true,
  onPreset,
  onToggleMentor,
  onToggleNotes,
  onToggleUv,
  onToggleDirector,
  onToggleViewMode,
  onEscape,
}) {
  useEffect(() => {
    if (!enabled) return undefined;

    function handleKeyDown(event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === 'Escape') {
        onEscape?.();
        return;
      }

      if (isTypingTarget(event.target)) return;

      const key = event.key.toLowerCase();

      if (key === '1') {
        onPreset?.('overview');
      } else if (key === '2') {
        onPreset?.('desk');
      } else if (key === '3') {
        onPreset?.('board');
      } else if (key === '4') {
        onPreset?.('display');
      } else if (key === 'm') {
        onToggleMentor?.();
      } else if (key === 'n') {
        onToggleNotes?.();
      } else if (key === 'u') {
        onToggleUv?.();
      } else if (key === 'p') {
        onToggleDirector?.();
      } else if (key === 'v') {
        onToggleViewMode?.();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, onPreset, onToggleMentor, onToggleNotes, onToggleUv, onToggleDirector, onToggleViewMode, onEscape]);
}
