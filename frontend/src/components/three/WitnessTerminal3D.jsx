import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Procedural 3D Witness Interrogation CRT Terminal placed on the side desk.
 * Features subtle glowing green/amber CRT accent, hover rim-glow, and click handler.
 */
export default function WitnessTerminal3D({
  position = [1.18, 0.78, 0.14],
  rotation = [0, -0.35, 0],
  isOpen = false,
  alibiTension = false,
  onClick,
}) {
  const [hovered, setHovered] = useState(false);
  const screenMatRef = useRef(null);
  const ledRef = useRef(null);
  const groupRef = useRef(null);

  const screenTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#071412';
      ctx.fillRect(0, 0, 256, 192);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
      for (let y = 0; y < 192; y += 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#10b981';
      ctx.font = 'bold 16px monospace';
      ctx.fillText('WITNESS TERMINAL', 20, 42);
      ctx.fillStyle = '#f59e0b';
      ctx.font = '13px monospace';
      ctx.fillText('VOICE LINK: READY', 20, 74);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px monospace';
      ctx.fillText('> CLICK TO INTERROGATE', 20, 114);
      ctx.fillText('> ALIBI MONITOR ACTIVE', 20, 138);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      const targetScale = hovered || isOpen ? 1.05 : 1.0;
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), Math.min(1, delta * 10));
    }
    if (screenMatRef.current) {
      const base = isOpen ? 0.85 : hovered ? 0.72 : 0.45;
      screenMatRef.current.emissiveIntensity = base + Math.sin(t * 2.5) * 0.06;
    }
    if (ledRef.current) {
      ledRef.current.emissiveIntensity = alibiTension
        ? 1.1 + Math.sin(t * 8) * 0.4
        : 0.7 + Math.sin(t * 2) * 0.15;
    }
  });

  const accentColor = alibiTension ? '#f59e0b' : '#10b981';

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={rotation}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Terminal Base */}
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.06, 0.3]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} metalness={0.35} />
      </mesh>

      {/* CRT Housing */}
      <mesh position={[0, 0.19, -0.02]} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.26, 0.24]} />
        <meshStandardMaterial color="#0f172a" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* Beveled Screen */}
      <mesh position={[0, 0.195, 0.102]}>
        <planeGeometry args={[0.27, 0.2]} />
        <meshStandardMaterial
          ref={screenMatRef}
          map={screenTexture}
          emissive={accentColor}
          emissiveMap={screenTexture}
          emissiveIntensity={0.5}
          roughness={0.18}
        />
      </mesh>

      {/* Status LED */}
      <mesh position={[0.13, 0.085, 0.103]}>
        <sphereGeometry args={[0.012, 12, 12]} />
        <meshStandardMaterial
          ref={ledRef}
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Compact Voice Mic Unit */}
      <mesh position={[0.14, 0.07, 0.09]} castShadow>
        <cylinderGeometry args={[0.012, 0.016, 0.07, 10]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
}
