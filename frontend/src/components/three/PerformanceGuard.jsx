import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/**
 * Lightweight rolling frame-time sampler inside <Canvas>.
 * Steps down DPR and disables heavy effects if FPS dips below 40 for > 2s.
 */
export default function PerformanceGuard({ onDowngrade }) {
  const { gl } = useThree();
  const slowDurationRef = useRef(0);
  const downgradedRef = useRef(false);

  useFrame((_, delta) => {
    if (downgradedRef.current) return;

    // Ignore tab-switch spikes (> 250ms)
    if (delta > 0.25) return;

    // < 40 FPS => delta > 0.025s
    if (delta > 0.025) {
      slowDurationRef.current += delta;
      if (slowDurationRef.current >= 2.0) {
        downgradedRef.current = true;
        gl.setPixelRatio(1);
        onDowngrade?.();
      }
    } else {
      slowDurationRef.current = Math.max(0, slowDurationRef.current - delta * 0.5);
    }
  });

  return null;
}
