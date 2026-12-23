import { useCallback, useState } from 'react';

const STORAGE_KEY = 'cz_graphics_quality';

export const QUALITY_PRESETS = {
  high: {
    label: 'High',
    dpr: [1, 2],
    shadows: 'soft',
    shadowMapSize: 2048,
    ambientParticles: true,
    fillLights: true,
  },
  balanced: {
    label: 'Balanced',
    dpr: [1, 1.5],
    shadows: 'percentage',
    shadowMapSize: 1024,
    ambientParticles: false,
    fillLights: true,
  },
  low: {
    label: 'Low',
    dpr: 1,
    shadows: false,
    shadowMapSize: 512,
    ambientParticles: false,
    fillLights: false,
  },
};

function readStoredQuality() {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val && QUALITY_PRESETS[val]) return val;
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return 'balanced';
    }
    return 'balanced';
  } catch {
    return 'balanced';
  }
}

export function useGraphicsQuality() {
  const [quality, setQualityState] = useState(() => readStoredQuality());

  const setQuality = useCallback((nextQuality) => {
    if (!QUALITY_PRESETS[nextQuality]) return;
    setQualityState(nextQuality);
    try {
      localStorage.setItem(STORAGE_KEY, nextQuality);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  return {
    quality,
    setQuality,
    presetConfig: QUALITY_PRESETS[quality] ?? QUALITY_PRESETS.balanced,
  };
}
