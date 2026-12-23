const PRESERVED_PREFERENCE_KEYS = new Set([
  'casezero_lang',
  'casezero_lighting_mood',
  'cz_graphics_quality',
  'cz_sound_muted',
]);

const USER_SCOPED_PREFIXES = [
  'casezero_timer_',
  'casezero_assist_',
  'casezero_cache_',
  'casezero_pending_note_',
  'casezero_hypotheses_',
  'cz_viewed_',
  'cz_relevant_',
  'cz_demo_',
  'sb-',
];

const USER_SCOPED_EXACT_KEYS = new Set(['casezero_tour_done']);

/**
 * Clears all user-scoped localStorage/sessionStorage keys on sign-out or 401
 * expiration while preserving harmless global UI preferences.
 */
export function clearUserSessionData() {
  try {
    if (typeof localStorage !== 'undefined') {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || PRESERVED_PREFERENCE_KEYS.has(key)) continue;
        if (
          USER_SCOPED_EXACT_KEYS.has(key) ||
          USER_SCOPED_PREFIXES.some((prefix) => key.startsWith(prefix))
        ) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => localStorage.removeItem(key));
    }
  } catch {
    // Ignore storage access errors
  }

  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.clear();
    }
  } catch {
    // Ignore storage access errors
  }
}
