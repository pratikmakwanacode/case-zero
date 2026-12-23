import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { soundEngine } from '../../utils/soundEngine.js';

export default function HologramMentor3D({
  position = [1.78, 1.32, -0.35],
  isThinking = false,
  isOpen = false,
  onClick,
}) {
  const groupRef = useRef(null);
  const outerRingRef = useRef(null);
  const innerRingRef = useRef(null);
  const coreRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const spinSpeed = isThinking ? 2.4 : hovered ? 1.1 : 0.45;

    if (groupRef.current) {
      groupRef.current.position.y = position[1] + Math.sin(t * 1.8) * 0.045;
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += delta * spinSpeed;
      outerRingRef.current.rotation.x = Math.sin(t * 0.7) * 0.35;
    }

    if (innerRingRef.current) {
      innerRingRef.current.rotation.y -= delta * spinSpeed * 1.3;
    }

    if (coreRef.current) {
      const pulse = isThinking
        ? 1 + Math.sin(t * 8) * 0.14
        : hovered || isOpen
          ? 1.08
          : 1 + Math.sin(t * 2.2) * 0.04;
      coreRef.current.scale.setScalar(pulse);
    }
  });

  const ringColor = isThinking ? '#F59E0B' : '#38BDF8';
  const coreColor = isThinking ? '#FBBF24' : '#22D3EE';

  return (
    <group position={[position[0], 0, position[2]]}>
      {/* Compact emitter pedestal */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.2, 0.84, 20]} />
        <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.03, 24]} />
        <meshStandardMaterial
          color="#1F2937"
          emissive={ringColor}
          emissiveIntensity={isThinking ? 1.1 : 0.45}
          metalness={0.7}
          roughness={0.3}
        />
      </mesh>

      {/* Floating Holographic Orb */}
      <group
        ref={groupRef}
        position={[0, position[1], 0]}
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.play('click');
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
        {/* Glowing Core */}
        <mesh ref={coreRef}>
          <icosahedronGeometry args={[0.14, 1]} />
          <meshStandardMaterial
            color={coreColor}
            emissive={coreColor}
            emissiveIntensity={isThinking ? 2.2 : hovered || isOpen ? 1.6 : 1.0}
            transparent
            opacity={0.85}
            roughness={0.15}
          />
        </mesh>

        {/* Outer Cyan/Amber Wireframe Ring */}
        <mesh ref={outerRingRef}>
          <torusGeometry args={[0.25, 0.01, 12, 36]} />
          <meshStandardMaterial
            color={ringColor}
            emissive={ringColor}
            emissiveIntensity={isThinking ? 1.8 : 0.9}
            wireframe
          />
        </mesh>

        {/* Inner Orthogonal Ring */}
        <mesh ref={innerRingRef} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.008, 10, 32]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#F59E0B"
            emissiveIntensity={isThinking ? 1.6 : 0.7}
            transparent
            opacity={0.8}
          />
        </mesh>

        <pointLight
          intensity={isThinking ? 3.5 : 1.6}
          distance={2.6}
          color={ringColor}
        />

        {(hovered || isThinking) && (
          <Html position={[0, 0.36, 0]} center distanceFactor={4}>
            <div className="pointer-events-none whitespace-nowrap rounded-md border border-cyan-400/50 bg-obsidian/95 px-2.5 py-1 font-mono text-[10px] font-medium text-cyan-300 shadow-dossier">
              {isThinking ? 'AI Mentor Thinking...' : 'AI Mentor // Click to Consult'}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
