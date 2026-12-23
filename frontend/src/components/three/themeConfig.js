export const ROOM_THEME_CONFIGS = {
  museum: {
    key: 'museum',
    label: 'Museum Gallery',
    background: '#0d121c',
    fogColor: '#0d121c',
    floorColor: '#121620',
    wallColor: '#171C28',
    sideWallColor: '#131824',
    deskSurfaceType: 'walnut',
    deskColor: '#3B2316',
    matColor: '#181B22',
    matAccent: '#D97706',
    boardSurfaceType: 'cork',
    boardColor: '#181C24',
    boardFrameColor: '#475569',
    accentColor: '#d97706',
    lampColor: '#ffcf87',
    rimLightColor: '#60a5fa',
    vitrineLightColor: '#FDE68A',
    particleColor: '#F59E0B',
  },
  science_lab: {
    key: 'science_lab',
    label: 'Science Lab',
    background: '#09131a',
    fogColor: '#09131a',
    floorColor: '#0f1c24',
    wallColor: '#13242f',
    sideWallColor: '#101e28',
    deskSurfaceType: 'steel',
    deskColor: '#334155',
    matColor: '#0f172a',
    matAccent: '#06b6d4',
    boardSurfaceType: 'whiteboard',
    boardColor: '#cbd5e1',
    boardFrameColor: '#94a3b8',
    accentColor: '#06b6d4',
    lampColor: '#e0f2fe',
    rimLightColor: '#22d3ee',
    vitrineLightColor: '#a5f3fc',
    particleColor: '#22d3ee',
  },
  cyber_ops: {
    key: 'cyber_ops',
    label: 'Cyber Ops',
    background: '#050914',
    fogColor: '#050914',
    floorColor: '#080e1d',
    wallColor: '#0b1224',
    sideWallColor: '#080e1c',
    deskSurfaceType: 'obsidian_hex',
    deskColor: '#0f172a',
    matColor: '#061224',
    matAccent: '#38bdf8',
    boardSurfaceType: 'dark_glass',
    boardColor: '#090e1a',
    boardFrameColor: '#1e3a5f',
    accentColor: '#38bdf8',
    lampColor: '#7dd3fc',
    rimLightColor: '#38bdf8',
    vitrineLightColor: '#38bdf8',
    particleColor: '#38bdf8',
  },
};

export function resolveRoomThemeKey(caseData) {
  const explicit = String(caseData?.room_theme || '').toLowerCase();
  if (explicit && ROOM_THEME_CONFIGS[explicit]) {
    return explicit;
  }
  const cat = String(caseData?.category || '');
  if (cat === 'Scientific Mystery') return 'science_lab';
  if (cat === 'Digital Literacy') return 'cyber_ops';
  return 'museum';
}

export function getRoomThemeConfig(caseData) {
  const key = resolveRoomThemeKey(caseData);
  return ROOM_THEME_CONFIGS[key] ?? ROOM_THEME_CONFIGS.museum;
}
