import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const INTRO_STORAGE_KEY = 'cz_intro_seen';
const INTRO_START_POS = [2.2, 3.6, 7.2];
const INTRO_START_TARGET = [0, 1.35, -0.4];

const SHOWCASE_SEQUENCE = ['overview', 'desk', 'display', 'board'];
const SHOWCASE_INTERVAL_SEC = 4.5;

const DESK_PROP_SLOTS = [
  [-0.95, 0.875, 0.26],
  [-0.48, 0.875, 0.32],
  [0.0, 0.875, 0.34],
  [0.48, 0.875, 0.32],
  [0.95, 0.875, 0.26],
];

export const CAMERA_PRESETS = {
  overview: {
    label: 'Overview',
    position: [0, 3.2, 6.5],
    target: [0, 1.2, 0],
  },
  desk: {
    label: 'Desk',
    position: [0.15, 1.78, 1.85],
    target: [0.12, 1.1, -0.15],
  },
  board: {
    label: 'Evidence Board',
    position: [0, 2.06, 0.45],
    target: [0, 2.05, -2.02],
  },
  display: {
    label: 'Display Case',
    position: [-1.3, 1.75, 1.75],
    target: [-2.15, 1.25, -0.75],
  },
};

export default function CameraRig({
  preset = 'overview',
  activeEvidenceId = null,
  evidence = [],
  drawerOffset = 0,
  showcaseActive = false,
  onStopShowcase,
  onSelectShowcasePreset,
  controlsRef,
  transitionKey = 0,
}) {
  const { camera } = useThree();
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.position));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.overview.target));
  const isAnimating = useRef(false);
  const introChecked = useRef(false);
  const smoothLambda = useRef(5.5);
  const parallaxOffset = useRef(new THREE.Vector2(0, 0));
  const showcaseTimer = useRef(0);
  const showcaseIdx = useRef(0);

  // Cancel Showcase Tour immediately on any user interaction
  useEffect(() => {
    if (!showcaseActive) return undefined;

    const cancel = () => {
      onStopShowcase?.();
    };

    window.addEventListener('pointerdown', cancel, { passive: true });
    window.addEventListener('keydown', cancel);
    window.addEventListener('wheel', cancel, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', cancel);
      window.removeEventListener('keydown', cancel);
      window.removeEventListener('wheel', cancel);
    };
  }, [showcaseActive, onStopShowcase]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!introChecked.current) {
      introChecked.current = true;
      let introSeen = false;
      try {
        introSeen = Boolean(sessionStorage.getItem(INTRO_STORAGE_KEY));
        sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
      } catch {
        introSeen = true;
      }

      if (!introSeen && !prefersReducedMotion && preset === 'overview' && !activeEvidenceId) {
        camera.position.set(...INTRO_START_POS);
        if (controlsRef?.current) {
          controlsRef.current.target.set(...INTRO_START_TARGET);
          controlsRef.current.update();
        }
        desiredPos.current.set(...CAMERA_PRESETS.overview.position);
        desiredTarget.current.set(...CAMERA_PRESETS.overview.target);
        smoothLambda.current = 2.2;
        isAnimating.current = true;
        return;
      }
    }

    if (activeEvidenceId) {
      const idx = evidence.findIndex((item) => item.id === activeEvidenceId);
      const slot = DESK_PROP_SLOTS[idx >= 0 ? Math.min(idx, DESK_PROP_SLOTS.length - 1) : 2];
      if (slot) {
        desiredTarget.current.set(slot[0], slot[1] + 0.04, slot[2]);
        desiredPos.current.set(slot[0] * 0.65, slot[1] + 0.72, slot[2] + 0.95);
        smoothLambda.current = 6.2;
        if (prefersReducedMotion) {
          camera.position.copy(desiredPos.current);
          controlsRef?.current?.target.copy(desiredTarget.current);
          controlsRef?.current?.update();
          isAnimating.current = false;
        } else {
          isAnimating.current = true;
        }
        return;
      }
    }

    const config = CAMERA_PRESETS[preset] ?? CAMERA_PRESETS.overview;
    const effectiveOffset =
      typeof window !== 'undefined' && window.innerWidth >= 1024 ? drawerOffset : 0;

    desiredPos.current.set(
      config.position[0] + effectiveOffset * 0.45,
      config.position[1],
      config.position[2],
    );
    desiredTarget.current.set(
      config.target[0] + effectiveOffset,
      config.target[1],
      config.target[2],
    );
    smoothLambda.current = showcaseActive ? 2.4 : 5.5;

    if (prefersReducedMotion) {
      camera.position.copy(desiredPos.current);
      if (controlsRef?.current) {
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
      } else {
        camera.lookAt(desiredTarget.current);
      }
      isAnimating.current = false;
      return;
    }

    isAnimating.current = true;
  }, [preset, activeEvidenceId, evidence, drawerOffset, showcaseActive, transitionKey, camera, controlsRef]);

  useEffect(() => {
    const controls = controlsRef?.current;
    if (!controls) return undefined;

    const stopAnimating = () => {
      isAnimating.current = false;
      if (showcaseActive) onStopShowcase?.();
    };

    controls.addEventListener('start', stopAnimating);
    return () => controls.removeEventListener('start', stopAnimating);
  }, [controlsRef, showcaseActive, onStopShowcase]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const controls = controlsRef?.current;

    if (showcaseActive && !activeEvidenceId) {
      showcaseTimer.current += dt;
      if (showcaseTimer.current >= SHOWCASE_INTERVAL_SEC) {
        showcaseTimer.current = 0;
        showcaseIdx.current = (showcaseIdx.current + 1) % SHOWCASE_SEQUENCE.length;
        onSelectShowcasePreset?.(SHOWCASE_SEQUENCE[showcaseIdx.current]);
      }
    } else {
      showcaseTimer.current = 0;
    }

    if (isAnimating.current) {
      const lambda = smoothLambda.current;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredPos.current.x, lambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredPos.current.y, lambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredPos.current.z, lambda, dt);

      if (controls) {
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.current.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.current.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.current.z, lambda, dt);
        controls.update();
      } else {
        camera.lookAt(desiredTarget.current);
      }

      const posDist = camera.position.distanceTo(desiredPos.current);
      const targetDist = controls ? controls.target.distanceTo(desiredTarget.current) : 0;

      if (posDist < 0.015 && targetDist < 0.015) {
        camera.position.copy(desiredPos.current);
        if (controls) {
          controls.target.copy(desiredTarget.current);
          controls.update();
        }
        isAnimating.current = false;
      }
      return;
    }

    if (preset === 'overview' && !activeEvidenceId && !showcaseActive) {
      const targetPx = THREE.MathUtils.clamp(state.pointer.x * 0.15, -0.15, 0.15);
      const targetPy = THREE.MathUtils.clamp(state.pointer.y * 0.15, -0.15, 0.15);
      const prevX = parallaxOffset.current.x;
      const prevY = parallaxOffset.current.y;
      const nextX = THREE.MathUtils.damp(prevX, targetPx, 3.2, dt);
      const nextY = THREE.MathUtils.damp(prevY, targetPy, 3.2, dt);

      camera.position.x += nextX - prevX;
      camera.position.y += nextY - prevY;
      parallaxOffset.current.set(nextX, nextY);
    }
  });

  return null;
}
