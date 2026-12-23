import { useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

function DioramaMesh() {
  const groupRef = useRef(null);
  const ringRef = useRef(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.25;
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = state.clock.elapsedTime * 0.35;
    }
  });

  return (
    <group ref={groupRef} position={[0, -0.15, 0]}>
      {/* Desk Plinth */}
      <RoundedBox args={[2.1, 0.12, 1.3]} position={[0, 0, 0]} radius={0.03}>
        <meshStandardMaterial color="#1E293B" roughness={0.6} metalness={0.25} />
      </RoundedBox>

      {/* Glowing Dossier Folder */}
      <group position={[0.2, 0.1, 0.1]} rotation={[0, -0.25, 0]}>
        <mesh>
          <boxGeometry args={[0.72, 0.04, 0.52]} />
          <meshStandardMaterial
            color="#92400E"
            emissive="#D97706"
            emissiveIntensity={0.22}
            roughness={0.7}
          />
        </mesh>
        <mesh position={[0, 0.03, 0]} rotation={[0, 0.08, 0]}>
          <boxGeometry args={[0.64, 0.02, 0.44]} />
          <meshStandardMaterial color="#F3F4F6" roughness={0.85} />
        </mesh>
      </group>

      {/* Low-Poly Desk Lamp */}
      <group position={[-0.65, 0.06, -0.25]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.04, 16]} />
          <meshStandardMaterial color="#374151" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.3, 0]} rotation={[0, 0, -0.18]}>
          <cylinderGeometry args={[0.02, 0.02, 0.56, 10]} />
          <meshStandardMaterial color="#4B5563" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0.08, 0.55, 0.04]} rotation={[0.25, 0, -0.4]}>
          <coneGeometry args={[0.16, 0.18, 16, 1, true]} />
          <meshStandardMaterial color="#D97706" metalness={0.4} roughness={0.4} side={2} />
        </mesh>
        <mesh position={[0.08, 0.5, 0.04]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#F59E0B" emissiveIntensity={2.2} />
        </mesh>
      </group>

      {/* Floating Amber Ring */}
      <mesh ref={ringRef} position={[0, 0.55, 0]} rotation={[Math.PI / 2.4, 0, 0]}>
        <torusGeometry args={[0.92, 0.015, 12, 48]} />
        <meshStandardMaterial
          color="#F59E0B"
          emissive="#F59E0B"
          emissiveIntensity={0.8}
          transparent
          opacity={0.75}
        />
      </mesh>
    </group>
  );
}

export function HeroDioramaFallback() {
  return (
    <div className="dossier-card flex h-[320px] w-full flex-col justify-between bg-obsidian-surface/80 p-6">
      <div className="flex items-center justify-between font-mono text-[11px] text-amber-glow">
        <span>CASE-001 // PREVIEW</span>
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
      </div>
      <div className="space-y-3">
        <div className="h-2.5 w-2/3 rounded bg-amber-dossier/30" />
        <div className="h-2 w-full rounded bg-dossier-border" />
        <div className="h-2 w-5/6 rounded bg-dossier-border" />
      </div>
      <div className="rounded-lg border border-amber-dossier/30 bg-amber-dossier/10 px-3.5 py-2 font-mono text-[11px] text-amber-glow">
        3D Investigation Room Ready • Think, Don&apos;t Just Ask
      </div>
    </div>
  );
}

export default function HeroDiorama3D() {
  const [webglOk] = useState(() => isWebGLAvailable());
  if (!webglOk) return <HeroDioramaFallback />;

  return (
    <div className="dossier-card relative h-[320px] w-full overflow-hidden bg-obsidian">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 1.4, 3.1], fov: 40 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <ambientLight intensity={0.45} color="#94A3B8" />
        <pointLight position={[-0.6, 1.2, 0.2]} intensity={3} color="#F59E0B" />
        <directionalLight position={[2, 3, 2]} intensity={1.1} color="#E2E8F0" />
        <DioramaMesh />
      </Canvas>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full border border-dossier-border bg-obsidian/85 px-2.5 py-1 font-mono text-[10px] text-dossier-muted">
        LIVE 3D DESK PREVIEW
      </div>
    </div>
  );
}
