export const ROOM_THEMES = {
  'Logical Mystery': {
    id: 'museum-gallery',
    label: 'Museum Gallery',
    background: '#0B0F17',
    fogColor: '#0B0F17',
    floorColor: '#11131A',
    wallColor: '#141824',
    sideWallColor: '#10141F',
    deskColor: '#2C1A12',
    spotlightColor: '#FDE68A',
    lampColor: '#F59E0B',
    rimLightColor: '#D97706',
    accentColor: '#F59E0B',
    particleColor: '#F59E0B',
  },
  'Scientific Mystery': {
    id: 'science-lab',
    label: 'Science Lab',
    background: '#091118',
    fogColor: '#091118',
    floorColor: '#0F1B24',
    wallColor: '#13222E',
    sideWallColor: '#0E1A24',
    deskColor: '#334155',
    spotlightColor: '#E0F2FE',
    lampColor: '#2DD4BF',
    rimLightColor: '#14B8A6',
    accentColor: '#2DD4BF',
    particleColor: '#5EEAD4',
  },
  'Digital Literacy': {
    id: 'cyber-ops',
    label: 'Cyber Ops Room',
    background: '#070B14',
    fogColor: '#070B14',
    floorColor: '#0B1020',
    wallColor: '#0E1529',
    sideWallColor: '#0A1021',
    deskColor: '#1E293B',
    spotlightColor: '#BFDBFE',
    lampColor: '#38BDF8',
    rimLightColor: '#3B82F6',
    accentColor: '#38BDF8',
    particleColor: '#38BDF8',
  },
};

export function getRoomTheme(category) {
  return ROOM_THEMES[category] ?? ROOM_THEMES['Logical Mystery'];
}

const MOOD_STORAGE_KEY = 'casezero_lighting_mood';

export const LIGHTING_MOODS = {
  noir: {
    id: 'noir',
    label: 'Noir Night',
    ambientIntensity: 0.42,
    spotIntensity: 52,
    overheadFillIntensity: 0.45,
    windowRimColor: '#60a5fa',
  },
  dusk: {
    id: 'dusk',
    label: 'Gallery Dusk',
    ambientIntensity: 0.78,
    spotIntensity: 58,
    overheadFillIntensity: 1.8,
    windowRimColor: '#fbbf24',
  },
  bright: {
    id: 'bright',
    label: 'Morning Brief',
    ambientIntensity: 1.3,
    spotIntensity: 72,
    overheadFillIntensity: 3.6,
    windowRimColor: '#e0f2fe',
  },
};

export function readStoredLightingMood() {
  try {
    const val = localStorage.getItem(MOOD_STORAGE_KEY);
    return val && LIGHTING_MOODS[val] ? val : 'noir';
  } catch {
    return 'noir';
  }
}

export function saveLightingMood(mood) {
  if (!LIGHTING_MOODS[mood]) return;
  try {
    localStorage.setItem(MOOD_STORAGE_KEY, mood);
  } catch {
    // Ignore storage quota errors
  }
}
