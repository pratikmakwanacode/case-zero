import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const PARTICLE_COUNT = 45;

/**
 * Subtle ambient dust motes concentrated near the desk lamp beam,
 * rendered strictly on High graphics preset and cleanly disposed on unmount.
 */
export default function AmbientParticles({ color = '#FDE68A' }) {
  const pointsRef = useRef(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const { geometry, speeds } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const driftSpeeds = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      positions[i * 3] = -1.6 + Math.random() * 3.2; // x around desk
      positions[i * 3 + 1] = 0.9 + Math.random() * 1.9; // y in lamp beam
      positions[i * 3 + 2] = -0.9 + Math.random() * 1.8; // z
      driftSpeeds[i] = 0.025 + Math.random() * 0.04;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, speeds: driftSpeeds };
  }, []);

  const material = useMemo(
    () =>
      new THREE.PointsMaterial({
        color,
        size: 0.025,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color],
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((_, delta) => {
    if (reducedMotion || !pointsRef.current) return;
    const posAttr = geometry.getAttribute('position');
    if (!posAttr) return;
    const arr = posAttr.array;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const yIdx = i * 3 + 1;
      arr[yIdx] += speeds[i] * delta;
      if (arr[yIdx] > 2.8) {
        arr[yIdx] = 0.9;
      }
    }
    posAttr.needsUpdate = true;
  });

  if (reducedMotion) return null;

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}
