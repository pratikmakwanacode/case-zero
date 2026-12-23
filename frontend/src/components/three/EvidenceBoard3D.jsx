import { useMemo, useState } from 'react';
import { Html, Line, RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { soundEngine } from '../../utils/soundEngine.js';
import { inferEvidencePhase } from './TimelineScrubber3D.jsx';

export const CARD_SLOTS = [
  [-1.08, 0.25, 0.048],
  [-0.36, 0.27, 0.048],
  [0.36, 0.25, 0.048],
  [1.08, 0.27, 0.048],
  [-0.72, -0.24, 0.048],
  [0.0, -0.22, 0.048],
  [0.72, -0.24, 0.048],
  [-1.25, -0.25, 0.048],
  [1.25, -0.25, 0.048],
];

export const BOARD_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'key', label: 'Key Clues' },
  { id: 'unconnected', label: 'Unconnected' },
];

export function BoardFilterBar({ filter, onChangeFilter }) {
  return (
    <div
      role="group"
      aria-label="3D Evidence Board filters"
      className="pointer-events-auto absolute bottom-16 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full border border-dossier-border bg-obsidian/90 p-1 shadow-dossier backdrop-blur-md"
    >
      {BOARD_FILTERS.map((opt) => {
        const active = filter === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => {
              soundEngine.play('click');
              onChangeFilter(opt.id);
            }}
            className={`rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
              active
                ? 'bg-amber-dossier text-obsidian'
                : 'text-dossier-muted hover:bg-slate-800/80 hover:text-dossier-text'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function readBoardPositions(caseId) {
  if (!caseId) return {};
  try {
    return JSON.parse(localStorage.getItem(`casezero_board_pos_${caseId}`) || '{}') || {};
  } catch {
    return {};
  }
}

function saveBoardPositions(caseId, positions) {
  if (!caseId) return;
  try {
    localStorage.setItem(`casezero_board_pos_${caseId}`, JSON.stringify(positions));
  } catch {
    // Ignore storage quota errors
  }
}

function snapToGrid(val, step = 0.18) {
  return Math.round(val / step) * step;
}

function PinnedCard({
  item,
  index,
  position,
  isViewed,
  isRelevant,
  isConnected = false,
  boardFilter = 'all',
  timelinePhase = 'all',
  onSelect,
  onStartDrag,
}) {
  const [hovered, setHovered] = useState(false);
  const code = `EV-${String(item?.display_order || index + 1).padStart(2, '0')}`;
  const itemPhase = inferEvidencePhase(item, index);
  const isPhaseActive = timelinePhase === 'all' || timelinePhase === itemPhase;
  const isPhaseHighlighted = timelinePhase !== 'all' && timelinePhase === itemPhase;

  const matchesFilter =
    boardFilter === 'all' ||
    (boardFilter === 'key' && isRelevant) ||
    (boardFilter === 'unconnected' && !isConnected);
  const isFilterHighlighted = boardFilter !== 'all' && matchesFilter;
  const isDimmed = !isPhaseActive || !matchesFilter;

  const cardColor = isPhaseHighlighted || isFilterHighlighted
    ? '#FDE68A'
    : isRelevant
      ? '#F7E7C4'
      : hovered
        ? '#FFFFFF'
        : '#F4EFE4';
  const pinColor = isDimmed
    ? '#4B5563'
    : isPhaseHighlighted || isFilterHighlighted || isRelevant
      ? '#D97706'
      : isViewed
        ? '#10B981'
        : '#DC2626';

  const tiltZ = ((index % 3) - 1) * 0.028;

  return (
    <group
      position={position}
      rotation={[0, 0, tiltZ]}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.play('inspect');
        onSelect?.(item);
      }}
      onPointerDown={(e) => {
        if (e.shiftKey || e.button === 2) return;
        e.stopPropagation();
        onStartDrag?.(item.id);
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
      {/* Subtle drop shadow behind index card */}
      <mesh position={[0.012, -0.012, -0.008]}>
        <planeGeometry args={[0.57, 0.39]} />
        <meshBasicMaterial color="#000000" transparent opacity={isDimmed ? 0.12 : 0.35} />
      </mesh>

      {/* Off-white / parchment investigation index card */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.56, 0.38, 0.014]} />
        <meshStandardMaterial
          color={cardColor}
          roughness={0.85}
          metalness={0.04}
          transparent={isDimmed}
          opacity={isDimmed ? 0.24 : 1}
        />
      </mesh>

      {!isDimmed && (isRelevant || isPhaseHighlighted || isFilterHighlighted) && (
        <mesh position={[0, 0, -0.004]}>
          <boxGeometry args={[0.59, 0.41, 0.01]} />
          <meshStandardMaterial
            color="#F59E0B"
            emissive="#F59E0B"
            emissiveIntensity={isPhaseHighlighted || isFilterHighlighted ? 0.9 : 0.45}
            transparent
            opacity={0.5}
          />
        </mesh>
      )}

      {/* Metallic Push-Pin */}
      <mesh position={[0, 0.145, 0.02]}>
        <sphereGeometry args={[0.02, 12, 12]} />
        <meshStandardMaterial
          color={pinColor}
          emissive={pinColor}
          emissiveIntensity={hovered ? 0.65 : 0.2}
          metalness={0.55}
          roughness={0.25}
        />
      </mesh>

      {/* Card Header Rule */}
      <mesh position={[0, 0.015, 0.008]}>
        <planeGeometry args={[0.46, 0.003]} />
        <meshBasicMaterial color="#D6CFC2" transparent opacity={isDimmed ? 0.2 : 0.9} />
      </mesh>

      <Text
        position={[-0.22, 0.075, 0.012]}
        fontSize={0.04}
        color="#B45309"
        anchorX="left"
        anchorY="middle"
      >
        {code}
      </Text>
      <Text
        position={[-0.22, -0.025, 0.012]}
        fontSize={0.036}
        maxWidth={0.44}
        lineHeight={1.2}
        color="#1F2937"
        anchorX="left"
        anchorY="top"
      >
        {(item?.title || 'Evidence').slice(0, 34)}
      </Text>
    </group>
  );
}

function ConnectionThread({ start, end, label, signal, dimmed = false }) {
  const [hovered, setHovered] = useState(false);

  const isContradiction = /contradict|conflict|false|disprove|mismatch/i.test(label || '');
  const isInteresting = signal === 'interesting_link';
  const baseColor = isInteresting ? '#F59E0B' : isContradiction ? '#DC2626' : '#B91C1C';
  const activeColor = isContradiction ? '#FB7185' : '#FBBF24';

  const { points, midpoint } = useMemo(() => {
    const p0 = new THREE.Vector3(start[0], start[1] + 0.145, start[2] + 0.02);
    const p2 = new THREE.Vector3(end[0], end[1] + 0.145, end[2] + 0.02);
    const mid = p0.clone().add(p2).multiplyScalar(0.5);
    mid.z += 0.08;
    mid.y -= 0.07; // Realistic catenary yarn sag

    const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
    return {
      points: curve.getPoints(24),
      midpoint: curve.getPoint(0.5),
    };
  }, [start, end]);

  return (
    <group>
      <Line
        points={points}
        color={hovered ? activeColor : baseColor}
        lineWidth={hovered ? 3.2 : isInteresting ? 2.4 : 1.75}
        transparent
        opacity={dimmed ? 0.18 : hovered || isInteresting ? 0.95 : 0.82}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      />
      {hovered && (label || isInteresting) && (
        <Html position={[midpoint.x, midpoint.y + 0.05, midpoint.z]} center distanceFactor={3.5}>
          <div className="pointer-events-none whitespace-nowrap rounded-md border border-amber-dossier/60 bg-obsidian/95 px-2.5 py-1 font-mono text-[10px] font-medium text-amber-glow shadow-dossier">
            {label || 'Linked'}
            {isInteresting && (
              <span className="ml-1.5 text-amber-300">• Worth examining closely</span>
            )}
          </div>
        </Html>
      )}
    </group>
  );
}

export default function EvidenceBoard3D({
  caseId = null,
  evidence = [],
  connections = [],
  viewedIds = new Set(),
  relevantIds = new Set(),
  boardFilter = 'all',
  timelinePhase = 'all',
  textures,
  onSelectEvidence,
  onFocusBoard,
  onDraggingChange,
}) {
  const [customPositions, setCustomPositions] = useState(() => readBoardPositions(caseId));
  const [draggingId, setDraggingId] = useState(null);

  const positionById = useMemo(() => {
    const map = new Map();
    evidence.slice(0, CARD_SLOTS.length).forEach((item, idx) => {
      const saved = customPositions[item.id];
      map.set(item.id, Array.isArray(saved) ? saved : CARD_SLOTS[idx]);
    });
    return map;
  }, [evidence, customPositions]);

  function handleBoardPointerMove(e) {
    if (!draggingId) return;
    e.stopPropagation();
    const localPt = e.point;
    // Convert world X/Y to board-local space (board is at [0, 2.05, -2.04])
    const snappedX = THREE.MathUtils.clamp(snapToGrid(localPt.x), -1.35, 1.35);
    const snappedY = THREE.MathUtils.clamp(snapToGrid(localPt.y - 2.05), -0.42, 0.4);
    setCustomPositions((prev) => ({
      ...prev,
      [draggingId]: [snappedX, snappedY, 0.048],
    }));
  }

  function handleEndDrag() {
    if (!draggingId) return;
    saveBoardPositions(caseId, customPositions);
    setDraggingId(null);
    onDraggingChange?.(false);
    document.body.style.cursor = 'auto';
  }

  const connectedIds = useMemo(() => {
    const set = new Set();
    connections.forEach((conn) => {
      if (conn.evidence_a_id) set.add(conn.evidence_a_id);
      if (conn.evidence_b_id) set.add(conn.evidence_b_id);
    });
    return set;
  }, [connections]);

  return (
    <group position={[0, 2.05, -2.04]}>
      {/* Beveled Brushed-Aluminum Outer Frame */}
      <RoundedBox
        args={[3.56, 1.54, 0.06]}
        radius={0.02}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.play('click');
          onFocusBoard?.();
        }}
      >
        <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.75} />
      </RoundedBox>

      {/* Corner Brackets */}
      {[
        [-1.72, 0.71, 0.032],
        [1.72, 0.71, 0.032],
        [-1.72, -0.71, 0.032],
        [1.72, -0.71, 0.032],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos} castShadow>
          <boxGeometry args={[0.12, 0.12, 0.015]} />
          <meshStandardMaterial color="#D97706" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}

      {/* Textured Dark Charcoal Cork Surface (supports free-drag magnetic grid snap) */}
      <mesh
        position={[0, 0, 0.025]}
        receiveShadow
        onPointerMove={handleBoardPointerMove}
        onPointerUp={handleEndDrag}
        onPointerLeave={handleEndDrag}
        onClick={(e) => {
          e.stopPropagation();
          soundEngine.play('click');
          onFocusBoard?.();
        }}
      >
        <boxGeometry args={[3.38, 1.38, 0.02]} />
        <meshStandardMaterial
          map={textures?.corkAlbedo ?? null}
          bumpMap={textures?.corkBump ?? null}
          bumpScale={0.015}
          color={textures?.corkAlbedo ? '#FFFFFF' : '#181C24'}
          roughness={0.92}
          metalness={0.04}
        />
      </mesh>

      <Text
        position={[-1.56, 0.59, 0.04]}
        fontSize={0.048}
        color="#F59E0B"
        anchorX="left"
        anchorY="middle"
      >
        EVIDENCE BOARD // {connections.length} {connections.length === 1 ? 'LINK' : 'LINKS'}
      </Text>

      {/* Timeline Ruler Lanes (Before | During | After) when Timeline mode is active */}
      {timelinePhase !== 'all' && (
        <group position={[0, 0, 0.038]}>
          {[-0.56, 0.56].map((x, i) => (
            <mesh key={i} position={[x, 0, 0]}>
              <planeGeometry args={[0.01, 1.24]} />
              <meshBasicMaterial color="#F59E0B" transparent opacity={0.35} />
            </mesh>
          ))}
          {[
            { x: -1.12, label: 'BEFORE' },
            { x: 0, label: 'DURING' },
            { x: 1.12, label: 'AFTER' },
          ].map((lane) => (
            <Text
              key={lane.label}
              position={[lane.x, 0.52, 0.004]}
              fontSize={0.038}
              color="#94A3B8"
              anchorX="center"
            >
              {lane.label}
            </Text>
          ))}
        </group>
      )}

      {/* Pinned Evidence Index Cards */}
      {evidence.slice(0, CARD_SLOTS.length).map((item, idx) => (
        <PinnedCard
          key={item.id}
          item={item}
          index={idx}
          position={positionById.get(item.id) ?? CARD_SLOTS[idx]}
          isViewed={viewedIds.has(item.id)}
          isRelevant={relevantIds.has(item.id)}
          isConnected={connectedIds.has(item.id)}
          boardFilter={boardFilter}
          timelinePhase={timelinePhase}
          onSelect={onSelectEvidence}
          onStartDrag={(id) => {
            setDraggingId(id);
            onDraggingChange?.(true);
            document.body.style.cursor = 'grabbing';
          }}
        />
      ))}

      {/* Curved Red/Amber Yarn Strings */}
      {connections.map((conn) => {
        const start = positionById.get(conn.evidence_a_id);
        const end = positionById.get(conn.evidence_b_id);
        if (!start || !end) return null;

        return (
          <ConnectionThread
            key={conn.id}
            start={start}
            end={end}
            label={conn.user_label}
            signal={conn.signal}
            dimmed={boardFilter === 'unconnected'}
          />
        );
      })}
    </group>
  );
}
