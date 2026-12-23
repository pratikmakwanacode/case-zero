import { useEffect, useMemo, useRef, useState } from 'react';
import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../../utils/soundEngine.js';

const DESK_PROP_SLOTS = [
  [-0.95, 0.875, 0.26],
  [-0.48, 0.875, 0.32],
  [0.0, 0.875, 0.34],
  [0.48, 0.875, 0.32],
  [0.95, 0.875, 0.26],
];

function PolaroidPrintProp({ title, code, matRef, emissiveColor }) {
  const photoTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 288;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Raised white Polaroid border
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, 256, 288);

      // Dark photographic frame
      const grad = ctx.createLinearGradient(18, 18, 238, 218);
      grad.addColorStop(0, '#0F172A');
      grad.addColorStop(1, '#1E293B');
      ctx.fillStyle = grad;
      ctx.fillRect(18, 18, 220, 200);

      // Subtle scene silhouette inside photo
      ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
      ctx.beginPath();
      ctx.arc(128, 118, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 42, 172, 152);

      // Handwritten-style caption strip underneath
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(code, 20, 246);
      ctx.font = '14px sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(String(title || 'Exhibit Photo').slice(0, 22), 20, 268);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, [title, code]);

  useEffect(() => {
    return () => photoTexture.dispose();
  }, [photoTexture]);

  return (
    <group rotation={[-0.03, 0, 0.02]}>
      <mesh position={[0, 0.005, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.19, 0.006, 0.22]} />
        <meshStandardMaterial
          ref={matRef}
          map={photoTexture}
          emissive={emissiveColor}
          emissiveIntensity={0.08}
          roughness={0.55}
        />
      </mesh>
    </group>
  );
}

function PropSilhouette({
  evidenceType,
  title,
  code,
  index,
  matRef,
  baseColor,
  emissiveColor,
  isViewed,
  hovered,
}) {
  const type = String(evidenceType || '').toLowerCase();

  // Polaroid Photo Print
  if (type === 'photo' || type === 'image') {
    return (
      <PolaroidPrintProp
        title={title}
        code={code}
        matRef={matRef}
        emissiveColor={emissiveColor}
      />
    );
  }

  // Tablet / Keycard / Electronic Log
  if (type === 'log' || type === 'data' || type === 'email') {
    return (
      <group>
        <mesh position={[0, 0.008, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.21, 0.014, 0.15]} />
          <meshStandardMaterial
            ref={matRef}
            color="#475569"
            emissive={emissiveColor}
            emissiveIntensity={0.1}
            metalness={0.75}
            roughness={0.28}
          />
        </mesh>
        <mesh position={[0, 0.016, 0]}>
          <boxGeometry args={[0.18, 0.003, 0.12]} />
          <meshStandardMaterial
            color="#0F172A"
            emissive="#38BDF8"
            emissiveIntensity={hovered ? 0.6 : 0.22}
            roughness={0.15}
            metalness={0.2}
          />
        </mesh>
      </group>
    );
  }

  // Magnifying Lens prop on 4th slot or timeline
  if (index === 3 || type === 'timeline') {
    return (
      <group>
        <mesh position={[0, 0.014, -0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.075, 0.01, 12, 28]} />
          <meshStandardMaterial
            ref={matRef}
            color="#D97706"
            emissive={emissiveColor}
            emissiveIntensity={0.12}
            metalness={0.85}
            roughness={0.25}
          />
        </mesh>
        <mesh position={[0, 0.014, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.068, 24]} />
          <meshStandardMaterial
            color="#BAE6FD"
            transparent
            opacity={0.38}
            roughness={0.08}
            metalness={0.1}
          />
        </mesh>
        <mesh position={[0, 0.012, 0.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.011, 0.014, 0.12, 12]} />
          <meshStandardMaterial color="#3B2316" roughness={0.5} />
        </mesh>
      </group>
    );
  }

  // Default: Manila Dossier Folder with tabbed flap & white paper edges
  return (
    <group>
      <mesh position={[0, 0.006, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.23, 0.008, 0.18]} />
        <meshStandardMaterial
          ref={matRef}
          color={baseColor}
          emissive={emissiveColor}
          emissiveIntensity={0.1}
          roughness={isViewed && !hovered ? 0.85 : 0.65}
        />
      </mesh>
      <mesh position={[-0.065, 0.006, -0.098]} castShadow>
        <boxGeometry args={[0.085, 0.008, 0.022]} />
        <meshStandardMaterial color="#B45309" roughness={0.7} />
      </mesh>
      <mesh position={[0.004, 0.014, 0.002]} rotation={[0, 0.04, 0]} castShadow>
        <boxGeometry args={[0.205, 0.008, 0.155]} />
        <meshStandardMaterial color="#F3EFE6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.02, 0.006]} rotation={[0, -0.02, 0]} castShadow>
        <boxGeometry args={[0.225, 0.005, 0.172]} />
        <meshStandardMaterial color="#C28D4E" roughness={0.75} />
      </mesh>
    </group>
  );
}

function EvidenceDeskProp({
  item,
  index,
  position,
  isViewed,
  isKeyClue,
  isConnected = false,
  isActive,
  uvActive = false,
  assistMode = 'standard',
  onSelect,
}) {
  const groupRef = useRef(null);
  const matRef = useRef(null);
  const [hovered, setHovered] = useState(false);

  const code = `EV-${String(item?.display_order || index + 1).padStart(2, '0')}`;
  const isGuidedUnlinked = assistMode === 'guided' && !isConnected;
  const showUvGlow = uvActive || (hovered && isGuidedUnlinked);
  const baseColor = isKeyClue ? '#D97706' : isViewed ? '#8B6F4E' : '#B8864B';
  const emissiveColor = showUvGlow
    ? '#A855F7'
    : hovered || isActive || isKeyClue || !isViewed
      ? '#F59E0B'
      : '#334155';

  useFrame((state, delta) => {
    const t = Math.min(1, delta * 8);
    if (groupRef.current) {
      const targetScale = hovered || isActive ? 1.04 : 1;
      const nextScale = THREE.MathUtils.lerp(groupRef.current.scale.x, targetScale, t);
      groupRef.current.scale.setScalar(nextScale);
    }

    if (matRef.current) {
      let targetIntensity = 0.05;
      if (showUvGlow) {
        targetIntensity = 0.5 + Math.sin(state.clock.elapsedTime * 3.5 + index) * 0.18;
      } else if (hovered || isActive) {
        targetIntensity = 0.45;
      } else if (isKeyClue) {
        targetIntensity = 0.28;
      } else if (!isViewed) {
        targetIntensity = 0.12 + Math.sin(state.clock.elapsedTime * 2.2 + index) * 0.08;
      }
      matRef.current.emissiveIntensity = THREE.MathUtils.lerp(
        matRef.current.emissiveIntensity,
        targetIntensity,
        t,
      );
    }
  });

  return (
    <group
      ref={groupRef}
      position={position}
      rotation={[0, (index - 2) * -0.09, 0]}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.play('inspect');
        onSelect?.(item);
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
      <PropSilhouette
        evidenceType={item?.evidence_type}
        title={item?.title}
        code={code}
        index={index}
        matRef={matRef}
        baseColor={baseColor}
        emissiveColor={emissiveColor}
        isViewed={isViewed}
        hovered={hovered}
      />

      {/* Diegetic Desk Status Ring & Checkmark Indicator */}
      {(isKeyClue || isViewed || hovered || isActive || showUvGlow) && (
        <group position={[0, 0.002, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.135, 0.156, 28]} />
            <meshStandardMaterial
              color={showUvGlow ? '#A855F7' : isKeyClue || hovered || isActive ? '#F59E0B' : '#10B981'}
              emissive={showUvGlow ? '#A855F7' : isKeyClue || hovered || isActive ? '#F59E0B' : '#10B981'}
              emissiveIntensity={showUvGlow ? 0.9 : isKeyClue ? 0.75 : hovered || isActive ? 0.6 : 0.35}
              transparent
              opacity={0.85}
            />
          </mesh>
          {isViewed && (
            <mesh position={[0.11, 0.003, -0.11]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.022, 16]} />
              <meshBasicMaterial color="#10B981" />
            </mesh>
          )}
        </group>
      )}

      {/* Floating label appears strictly on hover or active inspection */}
      {(hovered || isActive) && (
        <Html position={[0, 0.18, 0]} center distanceFactor={3.4}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-amber-dossier/60 bg-obsidian/95 px-2.5 py-1 font-mono text-[10px] font-medium text-amber-glow shadow-dossier">
            {code} • {(item?.title || 'Evidence').slice(0, 26)}
          </div>
        </Html>
      )}
    </group>
  );
}

export default function EvidenceObjects3D({
  evidence = [],
  connections = [],
  viewedIds = new Set(),
  relevantIds = new Set(),
  activeEvidenceId = null,
  uvActive = false,
  assistMode = 'standard',
  onSelectEvidence,
}) {
  const connectedIds = new Set();
  for (const c of connections) {
    if (c.evidence_a_id) connectedIds.add(c.evidence_a_id);
    if (c.evidence_b_id) connectedIds.add(c.evidence_b_id);
  }

  return (
    <group>
      {evidence.slice(0, DESK_PROP_SLOTS.length).map((item, idx) => (
        <EvidenceDeskProp
          key={item.id}
          item={item}
          index={idx}
          position={DESK_PROP_SLOTS[idx]}
          isViewed={viewedIds.has(item.id)}
          isKeyClue={relevantIds.has(item.id)}
          isConnected={connectedIds.has(item.id)}
          isActive={activeEvidenceId === item.id}
          uvActive={uvActive}
          assistMode={assistMode}
          onSelect={onSelectEvidence}
        />
      ))}
    </group>
  );
}
