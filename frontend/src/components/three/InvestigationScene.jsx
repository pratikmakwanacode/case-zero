import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
  RoundedBox,
} from '@react-three/drei';
import * as THREE from 'three';
import { AlertTriangle, GitBranch, Monitor, Sparkles as SparklesIcon } from 'lucide-react';
import { MODELS_3D } from '../../config/models3D.js';
import {
  LIGHTING_MOODS,
  readStoredLightingMood,
  saveLightingMood,
} from '../../config/roomThemes.js';
import { getRoomThemeConfig } from './themeConfig.js';
import { useGraphicsQuality } from '../../hooks/useGraphicsQuality.js';
import { soundEngine } from '../../utils/soundEngine.js';
import AssetModel from './AssetModel.jsx';
import AmbientParticles from './AmbientParticles.jsx';
import CameraRig, { CAMERA_PRESETS } from './CameraRig.jsx';
import CaseMonitor3D from './CaseMonitor3D.jsx';
import DirectorMode from './DirectorMode.jsx';
import EvidenceBoard3D, { BoardFilterBar, CARD_SLOTS } from './EvidenceBoard3D.jsx';
import EvidenceObjects3D from './EvidenceObjects3D.jsx';
import HologramMentor3D from './HologramMentor3D.jsx';
import WitnessTerminal3D from './WitnessTerminal3D.jsx';
import PerformanceGuard from './PerformanceGuard.jsx';
import PostFX from './PostFX.jsx';
import RoomMinimap from '../RoomMinimap.jsx';
import SceneTelemetry, { SceneTelemetrySampler, isDebug3DEnabled } from './SceneTelemetry.jsx';
import SceneToolbar from './SceneToolbar.jsx';
import TimelineScrubber3D from './TimelineScrubber3D.jsx';
import WindowAtmosphere from './WindowAtmosphere.jsx';
import {
  createProceduralTextureSet,
  disposeProceduralTextureSet,
} from './proceduralTextures.js';
import { roomAudio } from '../../utils/roomAudio.js';

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, info) {
    console.error('3D Canvas Error:', error, info);
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

class ChildErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { errorMessage: null };
  }
  static getDerivedStateFromError(error) {
    return { errorMessage: error?.message || String(error) };
  }
  componentDidCatch(error, info) {
    console.error(`3D Child Error [${this.props.name}]:`, error, info);
    this.props.onChildError?.(this.props.name, error?.message || String(error));
  }
  render() {
    if (this.state.errorMessage) return null;
    return this.props.children;
  }
}

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

function ProceduralDisplayCase({ hovered, highQuality = true }) {
  return (
    <group>
      {/* Pedestal Base */}
      <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.08, 0.82]} />
        <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.72, 0.9, 0.72]} />
        <meshStandardMaterial color="#151D2C" roughness={0.62} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.78, 0.05, 0.78]} />
        <meshStandardMaterial color="#1F2937" roughness={0.35} metalness={0.65} />
      </mesh>

      {/* Brass Plaque */}
      <mesh position={[0, 0.82, 0.365]}>
        <boxGeometry args={[0.34, 0.09, 0.01]} />
        <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Museum-Grade Framed Glass Vitrine */}
      <mesh position={[0, 1.32, 0]}>
        <boxGeometry args={[0.62, 0.58, 0.62]} />
        {highQuality ? (
          <meshPhysicalMaterial
            color="#E0F2FE"
            transmission={0.9}
            thickness={0.12}
            roughness={0.05}
            ior={1.45}
            transparent
            opacity={hovered ? 0.95 : 0.88}
          />
        ) : (
          <meshStandardMaterial
            color="#38BDF8"
            transparent
            opacity={hovered ? 0.28 : 0.18}
            roughness={0.1}
            metalness={0.2}
          />
        )}
      </mesh>

      {/* Brass Corner Trim Posts */}
      {[
        [-0.31, 1.32, -0.31],
        [0.31, 1.32, -0.31],
        [-0.31, 1.32, 0.31],
        [0.31, 1.32, 0.31],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos}>
          <boxGeometry args={[0.022, 0.6, 0.022]} />
          <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.25} />
        </mesh>
      ))}
      <mesh position={[0, 1.62, 0]}>
        <boxGeometry args={[0.65, 0.025, 0.65]} />
        <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.25} />
      </mesh>

      {/* Internal Soft Downlight & Artifact Silhouette */}
      <pointLight position={[0, 1.54, 0]} intensity={1.6} distance={1.4} color="#FDE68A" />
      <mesh position={[0, 1.15, 0]} castShadow>
        <octahedronGeometry args={[0.11, 0]} />
        <meshStandardMaterial
          color="#F59E0B"
          metalness={0.75}
          roughness={0.2}
          emissive="#D97706"
          emissiveIntensity={hovered ? 0.45 : 0.15}
        />
      </mesh>
    </group>
  );
}

function DisplayCaseProp({ onFocusDisplay, highQuality }) {
  const [hovered, setHovered] = useState(false);

  return (
    <group
      position={[-2.15, 0, -0.75]}
      rotation={[0, 0.35, 0]}
      onClick={(e) => {
        e.stopPropagation();
        if (!soundEngine.isMuted()) roomAudio.playGlassTap();
        onFocusDisplay?.();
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
      <AssetModel
        url={MODELS_3D.displayCase}
        fallback={<ProceduralDisplayCase hovered={hovered} highQuality={highQuality} />}
      />
    </group>
  );
}

function ProceduralDesk({ deskColor = '#3B2316', textures }) {
  return (
    <group>
      {/* Beveled Walnut Desktop */}
      <RoundedBox
        args={[2.95, 0.08, 1.38]}
        position={[0, 0.83, 0]}
        radius={0.02}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial
          map={textures?.walnutAlbedo ?? null}
          bumpMap={textures?.walnutBump ?? null}
          bumpScale={0.012}
          roughnessMap={textures?.walnutRoughness ?? null}
          color={textures?.walnutAlbedo ? '#FFFFFF' : deskColor}
          roughness={0.44}
          metalness={0.08}
          clearcoat={0.25}
          clearcoatRoughness={0.35}
        />
      </RoundedBox>

      {/* Stitched Leather Center Desk Mat */}
      <RoundedBox args={[1.45, 0.008, 0.72]} position={[0, 0.873, 0.14]} radius={0.004} receiveShadow>
        <meshStandardMaterial color="#181B22" roughness={0.82} metalness={0.05} />
      </RoundedBox>

      {/* Steel Legs & Crossbar Frame */}
      {[
        [-1.34, 0.4, -0.56],
        [1.34, 0.4, -0.56],
        [-1.34, 0.4, 0.56],
        [1.34, 0.4, 0.56],
      ].map((pos, idx) => (
        <mesh key={idx} position={pos} castShadow receiveShadow>
          <boxGeometry args={[0.065, 0.8, 0.065]} />
          <meshStandardMaterial color="#1E293B" roughness={0.38} metalness={0.78} />
        </mesh>
      ))}
      <mesh position={[0, 0.24, -0.56]} castShadow>
        <boxGeometry args={[2.68, 0.04, 0.04]} />
        <meshStandardMaterial color="#1E293B" roughness={0.38} metalness={0.78} />
      </mesh>

      {/* Side Drawer Unit with Brushed-Brass Handles */}
      <group position={[0.98, 0.48, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.62, 1.12]} />
          <meshStandardMaterial
            map={textures?.walnutAlbedo ?? null}
            color={textures?.walnutAlbedo ? '#D4C5B9' : deskColor}
            roughness={0.5}
          />
        </mesh>
        {[0.18, 0.0, -0.18].map((y, i) => (
          <group key={i} position={[0, y, 0.565]}>
            <mesh>
              <boxGeometry args={[0.52, 0.14, 0.015]} />
              <meshStandardMaterial color="#2D1A10" roughness={0.55} />
            </mesh>
            <mesh position={[0, 0, 0.015]}>
              <boxGeometry args={[0.16, 0.016, 0.018]} />
              <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.25} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function FocusLightingRig({ evidence, activeEvidenceId, moodConfig, presetConfig, theme }) {
  const ambientRef = useRef(null);
  const focusSpotRef = useRef(null);
  const focusTargetObj = useMemo(() => new THREE.Object3D(), []);
  const desiredTargetPos = useRef(new THREE.Vector3(0, 2.05, -2.02));

  useEffect(() => {
    if (!activeEvidenceId) return;
    const idx = evidence.findIndex((item) => item.id === activeEvidenceId);
    const slot = CARD_SLOTS[idx >= 0 ? Math.min(idx, CARD_SLOTS.length - 1) : 0];
    if (slot) {
      desiredTargetPos.current.set(slot[0], 2.05 + slot[1], -2.06 + slot[2]);
    }
  }, [activeEvidenceId, evidence]);

  useFrame((_, delta) => {
    const t = Math.min(1, delta * 5.5);
    const baseAmbient = presetConfig.fillLights
      ? moodConfig.ambientIntensity
      : moodConfig.ambientIntensity + 0.14;
    const targetAmbient = activeEvidenceId ? Math.max(0.14, baseAmbient * 0.48) : baseAmbient;

    if (ambientRef.current) {
      ambientRef.current.intensity = THREE.MathUtils.lerp(
        ambientRef.current.intensity,
        targetAmbient,
        t,
      );
    }

    if (focusSpotRef.current) {
      const targetIntensity = activeEvidenceId ? 24 : 0;
      focusSpotRef.current.intensity = THREE.MathUtils.lerp(
        focusSpotRef.current.intensity,
        targetIntensity,
        t,
      );
      focusTargetObj.position.lerp(desiredTargetPos.current, t);
      focusTargetObj.updateMatrixWorld();
      focusSpotRef.current.target = focusTargetObj;
    }
  });

  return (
    <>
      <primitive object={focusTargetObj} />
      <ambientLight
        ref={ambientRef}
        intensity={presetConfig.fillLights ? moodConfig.ambientIntensity : moodConfig.ambientIntensity + 0.14}
        color={moodConfig.id === 'bright' ? '#F8FAFC' : '#94A3B8'}
      />
      <spotLight
        ref={focusSpotRef}
        position={[0, 2.75, -0.35]}
        angle={0.34}
        penumbra={0.7}
        intensity={0}
        color={theme.spotlightColor}
      />
    </>
  );
}

function RoomGeometry({
  caseData,
  evidence,
  connections,
  viewedIds,
  relevantIds,
  activeEvidenceId,
  hintsUsed = 0,
  assistMode = 'standard',
  uvActive = false,
  heavyEffects = true,
  boardFilter,
  timelinePhase,
  presetConfig,
  quality,
  lightingMood,
  theme,
  moodConfig,
  onSelectEvidence,
  onFocusBoard,
  onFocusDisplay,
  isMentorThinking,
  isMentorOpen,
  onOpenMentor,
  isWitnessOpen,
  onOpenWitness,
  onChildError,
  onDraggingChange,
}) {
  const caseTitle = (caseData?.title || 'Active Investigation').slice(0, 38);
  const textures = useMemo(() => createProceduralTextureSet(theme), [theme]);

  useEffect(() => {
    return () => {
      disposeProceduralTextureSet(textures);
    };
  }, [textures]);

  return (
    <group>
      {/* HDRI Studio / Window Reflections (baked once at frames=1) */}
      <Environment resolution={256} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#FDE68A"
          scale={[3, 2, 1]}
          position={[-3, 2.6, 1.5]}
          target={[0, 1, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#93C5FD"
          scale={[4, 3, 1]}
          position={[4, 2.8, 1]}
          target={[0, 1, 0]}
        />
      </Environment>

      {/* Contact Shadows on High preset for grounded props (disabled when PerformanceGuard downgrades) */}
      {quality === 'high' && heavyEffects && (
        <ContactShadows position={[0, 0.005, 0]} opacity={0.55} scale={12} blur={2.2} far={4} />
      )}
      {/* Adaptive Lighting + Focus Spotlight */}
      <FocusLightingRig
        evidence={evidence}
        activeEvidenceId={activeEvidenceId}
        moodConfig={moodConfig}
        presetConfig={presetConfig}
        theme={theme}
      />
      <hemisphereLight args={['#cbd5e1', '#1e293b', 0.6]} />
      <pointLight position={[0, 2.8, 1.5]} intensity={12} distance={14} decay={2} color="#fde68a" />
      <spotLight
        position={[0, 4.4, 1.8]}
        angle={0.58}
        penumbra={0.65}
        intensity={moodConfig.spotIntensity}
        color={theme.spotlightColor}
        castShadow={Boolean(presetConfig.shadows)}
        shadow-mapSize-width={presetConfig.shadowMapSize}
        shadow-mapSize-height={presetConfig.shadowMapSize}
      />
      {moodConfig.overheadFillIntensity > 0 && (
        <directionalLight
          position={[1.5, 4.2, 2.5]}
          intensity={moodConfig.overheadFillIntensity}
          color="#F1F5F9"
        />
      )}
      <pointLight
        position={[-1.05, 1.48, 0.15]}
        intensity={3.2}
        distance={3.2}
        color={theme.lampColor}
      />
      {presetConfig.fillLights && (
        <pointLight
          position={[-2.15, 2.1, -0.4]}
          intensity={2.2}
          distance={3.5}
          color={theme.rimLightColor}
        />
      )}

      {presetConfig.ambientParticles && (
        <ChildErrorBoundary name="AmbientParticles" onChildError={onChildError}>
          <AmbientParticles color={theme.particleColor} />
        </ChildErrorBoundary>
      )}

      {/* Hardwood / Dark Slate Floor (soft MeshReflectorMaterial on High preset, PBR fallback on Balanced/Low) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[12, 10]} />
        {quality === 'high' && heavyEffects ? (
          <MeshReflectorMaterial
            resolution={256}
            blur={[200, 100]}
            mixBlur={1}
            mixStrength={0.35}
            roughness={0.85}
            metalness={0.15}
            mirror={0.18}
            color={theme.floorColor || '#121620'}
          />
        ) : (
          <meshStandardMaterial
            map={textures.floorAlbedo}
            roughnessMap={textures.floorRoughness}
            color="#FFFFFF"
            roughness={0.65}
            metalness={0.14}
          />
        )}
      </mesh>

      {/* Brushed Plaster / Concrete Back & Side Walls */}
      <mesh position={[0, 2.4, -2.2]} receiveShadow>
        <boxGeometry args={[12, 5, 0.2]} />
        <meshStandardMaterial
          map={textures.plasterAlbedo}
          bumpMap={textures.plasterBump}
          bumpScale={0.01}
          color="#FFFFFF"
          roughness={0.88}
          metalness={0.04}
        />
      </mesh>
      <mesh position={[-4.8, 2.4, 0.6]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7, 5, 0.2]} />
        <meshStandardMaterial
          map={textures.plasterAlbedo}
          bumpMap={textures.plasterBump}
          bumpScale={0.01}
          color="#E2E8F0"
          roughness={0.9}
        />
      </mesh>
      <mesh position={[4.8, 2.4, 0.6]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[7, 5, 0.2]} />
        <meshStandardMaterial
          map={textures.plasterAlbedo}
          bumpMap={textures.plasterBump}
          bumpScale={0.01}
          color="#E2E8F0"
          roughness={0.9}
        />
      </mesh>

      {/* Architectural Baseboards / Skirting */}
      <mesh position={[0, 0.07, -2.08]} receiveShadow>
        <boxGeometry args={[9.6, 0.14, 0.04]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>
      <mesh position={[-4.68, 0.07, 0.6]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[6.8, 0.14, 0.04]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>
      <mesh position={[4.68, 0.07, 0.6]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <boxGeometry args={[6.8, 0.14, 0.04]} />
        <meshStandardMaterial color="#0F172A" roughness={0.6} />
      </mesh>

      {/* Vertical Architectural Wall Slats Behind Evidence Board */}
      {[-2.3, -2.1, -1.9, 1.9, 2.1, 2.3].map((x, idx) => (
        <mesh key={idx} position={[x, 2.1, -2.08]} castShadow receiveShadow>
          <boxGeometry args={[0.06, 3.8, 0.03]} />
          <meshStandardMaterial color="#1E293B" roughness={0.55} metalness={0.15} />
        </mesh>
      ))}

      {/* Living Window Atmosphere (moonlight rim, animated rain, distant city bokeh) */}
      <WindowAtmosphere
        lightingMood={lightingMood}
        quality={heavyEffects ? quality : 'low'}
      />

      {/* Display Case Prop */}
      <DisplayCaseProp
        onFocusDisplay={onFocusDisplay}
        highQuality={quality === 'high' && heavyEffects}
      />

      {/* 3D Evidence Board */}
      <ChildErrorBoundary name="EvidenceBoard3D" onChildError={onChildError}>
        <EvidenceBoard3D
          caseId={caseData?.id}
          evidence={evidence}
          connections={connections}
          viewedIds={viewedIds}
          relevantIds={relevantIds}
          boardFilter={boardFilter}
          timelinePhase={timelinePhase}
          textures={textures}
          onSelectEvidence={onSelectEvidence}
          onFocusBoard={onFocusBoard}
          onDraggingChange={onDraggingChange}
        />
      </ChildErrorBoundary>

      {/* Interactive Desk Evidence Props */}
      <ChildErrorBoundary name="EvidenceObjects3D" onChildError={onChildError}>
        <EvidenceObjects3D
          evidence={evidence}
          connections={connections}
          viewedIds={viewedIds}
          relevantIds={relevantIds}
          activeEvidenceId={activeEvidenceId}
          uvActive={uvActive}
          assistMode={assistMode}
          onSelectEvidence={onSelectEvidence}
        />
      </ChildErrorBoundary>

      {/* Holographic 3D AI Mentor */}
      <HologramMentor3D
        isThinking={isMentorThinking}
        isOpen={isMentorOpen}
        onClick={onOpenMentor}
      />

      {/* 3D Voice Witness / Suspect Interrogation Terminal */}
      <WitnessTerminal3D
        isOpen={isWitnessOpen}
        onClick={onOpenWitness}
      />

      {/* Central Investigation Desk */}
      <group position={[0, 0, 0]}>
        <AssetModel
          url={MODELS_3D.desk}
          fallback={<ProceduralDesk deskColor={theme.deskColor} textures={textures} />}
        />

        {/* Articulated Architect Desk Lamp */}
        <group position={[-1.12, 0.87, -0.25]}>
          {/* Heavy Base */}
          <mesh position={[0, 0.02, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.14, 0.04, 24]} />
            <meshStandardMaterial color="#1E293B" metalness={0.75} roughness={0.32} />
          </mesh>
          {/* Lower Arm */}
          <mesh position={[0.04, 0.18, 0]} rotation={[0, 0, -0.25]} castShadow>
            <cylinderGeometry args={[0.015, 0.015, 0.34, 12]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
          </mesh>
          {/* Brass Elbow Joint */}
          <mesh position={[0.08, 0.33, 0]}>
            <sphereGeometry args={[0.024, 12, 12]} />
            <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.25} />
          </mesh>
          {/* Upper Arm */}
          <mesh position={[0.16, 0.43, 0.04]} rotation={[0.2, 0, -0.65]} castShadow>
            <cylinderGeometry args={[0.013, 0.013, 0.28, 12]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.28} />
          </mesh>
          {/* Lamp Shade + Brass Rim + Warm Bulb Filament */}
          <group position={[0.25, 0.47, 0.07]} rotation={[0.28, 0, -0.45]}>
            <mesh castShadow>
              <coneGeometry args={[0.13, 0.16, 24, 1, true]} />
              <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.35} side={2} />
            </mesh>
            <mesh position={[0, -0.078, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.13, 0.008, 10, 24]} />
              <meshStandardMaterial color="#D97706" metalness={0.85} roughness={0.25} />
            </mesh>
            <mesh position={[0, -0.03, 0]}>
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshStandardMaterial
                color="#FEF3C7"
                emissive="#ffcf87"
                emissiveIntensity={2.6}
              />
            </mesh>
            <spotLight
              position={[0, -0.04, 0]}
              angle={0.75}
              penumbra={0.65}
              intensity={14}
              distance={4}
              color="#ffcf87"
            />
          </group>
        </group>

        {/* Grounded Dark Ceramic Coffee Mug */}
        <group position={[0.85, 0.875, -0.18]}>
          <mesh position={[0, 0.048, 0]} castShadow>
            <cylinderGeometry args={[0.042, 0.038, 0.095, 20]} />
            <meshStandardMaterial color="#111827" roughness={0.3} metalness={0.15} />
          </mesh>
          <mesh position={[0.045, 0.05, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <torusGeometry args={[0.025, 0.006, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#111827" roughness={0.3} />
          </mesh>
        </group>

        {/* Live Case Computer Monitor */}
        <ChildErrorBoundary name="CaseMonitor3D" onChildError={onChildError}>
          <CaseMonitor3D
            caseId={caseData?.id}
            caseTitle={caseTitle}
            viewedCount={viewedIds.size}
            totalEvidence={evidence.length}
            connectionsCount={connections.length}
            hintsUsed={hintsUsed}
            assistMode={assistMode}
            isMentorThinking={isMentorThinking}
            theme={theme}
            onFocusBoard={onFocusBoard}
          />
        </ChildErrorBoundary>

        {/* Stacked Dossier Folders */}
        <group position={[0.92, 0.87, 0.16]} rotation={[0, -0.22, 0]}>
          <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.025, 0.26]} />
            <meshStandardMaterial color="#78350F" roughness={0.85} />
          </mesh>
          <mesh position={[0.02, 0.04, 0.01]} rotation={[0, 0.12, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.35, 0.025, 0.25]} />
            <meshStandardMaterial color="#92400E" roughness={0.85} />
          </mesh>
          <mesh position={[-0.01, 0.065, -0.01]} rotation={[0, -0.08, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.022, 0.24]} />
            <meshStandardMaterial color="#B45309" roughness={0.8} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

export default function InvestigationScene({
  caseData,
  evidence = [],
  connections = [],
  viewedIds = new Set(),
  relevantIds = new Set(),
  activeEvidenceId = null,
  hintsUsed = 0,
  assistMode = 'standard',
  onSelectEvidence,
  onManageConnections,
  onOpenMentor,
  isMentorThinking = false,
  isMentorOpen = false,
  onOpenWitness,
  isWitnessOpen = false,
  externalPreset = null,
  externalPresetKey = 0,
  onFallbackTo2D,
  onContextLost,
  onRestartTour,
}) {
  const [webglOk, setWebglOk] = useState(() => isWebGLAvailable());
  const [contextLost, setContextLost] = useState(false);
  const [preset, setPreset] = useState('overview');
  const [transitionKey, setTransitionKey] = useState(0);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());

  const { quality, setQuality, presetConfig } = useGraphicsQuality();
  const [lightingMood, setLightingMood] = useState(() => readStoredLightingMood());
  const [timelineActive, setTimelineActive] = useState(false);
  const [timelinePhase, setTimelinePhase] = useState('all');
  const [boardFilter, setBoardFilter] = useState('all');
  const [showcaseActive, setShowcaseActive] = useState(false);
  const [directorMode, setDirectorMode] = useState(false);
  const [uvActive, setUvActive] = useState(false);
  const [heavyEffects, setHeavyEffects] = useState(true);
  const [boardDragging, setBoardDragging] = useState(false);
  const [perfToast, setPerfToast] = useState(false);
  const [telemetryStats, setTelemetryStats] = useState(null);
  const [childErrors, setChildErrors] = useState([]);

  const handleChildError = (name, message) => {
    setChildErrors((prev) => [...prev, { name, message }]);
  };
  const theme = getRoomThemeConfig(caseData);
  const moodConfig = LIGHTING_MOODS[lightingMood] ?? LIGHTING_MOODS.noir;
  const controlsRef = useRef(null);
  const savedDirectorStateRef = useRef(null);

  useEffect(() => {
    function enterDirector() {
      if (directorMode) return;
      savedDirectorStateRef.current = { lightingMood, quality, showcaseActive };
      setLightingMood('dusk');
      setQuality('high');
      setShowcaseActive(true);
      setDirectorMode(true);
    }

    function exitDirector() {
      if (!directorMode) return;
      const prev = savedDirectorStateRef.current;
      if (prev) {
        setLightingMood(prev.lightingMood);
        setQuality(prev.quality);
        setShowcaseActive(prev.showcaseActive);
      } else {
        setShowcaseActive(false);
      }
      setDirectorMode(false);
    }

    function handleRoomCmd(event) {
      const action = event?.detail?.action;
      if (action === 'toggle-showcase') {
        setShowcaseActive((prev) => !prev);
      } else if (action === 'toggle-uv') {
        setUvActive((prev) => !prev);
      } else if (action === 'sync-mute') {
        setMuted(soundEngine.isMuted());
      } else if (action === 'toggle-director') {
        if (directorMode) exitDirector();
        else enterDirector();
      } else if (action === 'exit-director') {
        exitDirector();
      }
    }
    window.addEventListener('casezero:command', handleRoomCmd);
    return () => window.removeEventListener('casezero:command', handleRoomCmd);
  }, [directorMode, lightingMood, quality, showcaseActive, setQuality]);

  function handleCycleLightingMood() {
    const order = ['noir', 'dusk', 'bright'];
    const nextMood = order[(order.indexOf(lightingMood) + 1) % order.length];
    setLightingMood(nextMood);
    saveLightingMood(nextMood);
    soundEngine.play('click');
  }
  const canvasCleanupRef = useRef(null);

  useEffect(() => {
    setWebglOk(isWebGLAvailable());
    return () => {
      canvasCleanupRef.current?.();
      soundEngine.stopAmbient();
    };
  }, []);

  useEffect(() => {
    if (externalPreset && CAMERA_PRESETS[externalPreset]) {
      setPreset(externalPreset);
      setTransitionKey((k) => k + 1);
    }
  }, [externalPreset, externalPresetKey]);

  function selectPreset(nextPreset) {
    soundEngine.play('click');
    setPreset(nextPreset);
    setTransitionKey((k) => k + 1);
  }

  function handleToggleMute() {
    const nextMuted = soundEngine.toggleMute();
    setMuted(nextMuted);
  }

  if (!webglOk || contextLost) {
    return (
      <div className="dossier-card flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
        <AlertTriangle className="h-8 w-8 text-amber-glow" />
        <h3 className="mt-4 text-base font-semibold text-dossier-text">
          3D WebGL Renderer Unavailable
        </h3>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-dossier-muted">
          Your browser or GPU context could not initialize WebGL. Switch to the classic 2D Evidence
          Room for full speed and zero interruption.
        </p>
        {onFallbackTo2D && (
          <button type="button" onClick={onFallbackTo2D} className="btn-primary mt-5 text-xs">
            <Monitor className="h-4 w-4" />
            Switch to 2D Evidence Room
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className="dossier-card relative w-full overflow-hidden bg-slate-950"
      style={{ position: 'relative', width: '100%', height: '65vh', minHeight: '500px' }}
    >
      {childErrors.length > 0 && (
        <div className="absolute inset-x-4 top-14 z-30 rounded-lg border border-red-500 bg-red-950/90 p-3 font-mono text-xs text-red-300">
          {childErrors.map((e, i) => (
            <div key={i}>
              [{e.name}] {e.message}
            </div>
          ))}
        </div>
      )}
      {/* Minimal CSS-only Cinematic Vignette for Noir mood (zero GPU post-processing cost) */}
      {lightingMood === 'noir' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            background:
              'radial-gradient(circle at center, transparent 52%, rgba(5, 8, 15, 0.65) 100%)',
          }}
        />
      )}

      {/* Director Mode Corner Title Card */}
      <DirectorMode
        active={directorMode}
        caseId={caseData?.id}
        caseTitle={caseData?.title}
      />

      {/* Top HUD (hidden in Director Mode) */}
      {!directorMode && (
      <div className="pointer-events-none absolute inset-x-4 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 rounded-full border border-dossier-border bg-obsidian/85 px-3 py-1 font-mono text-[10px] text-dossier-muted backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-glow" />
          CLICK BOARD OR DISPLAY CASE • HOVER LINKS
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenMentor && (
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                onOpenMentor();
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/50 bg-obsidian/90 px-3 py-1.5 font-mono text-[11px] font-semibold text-cyan-300 shadow-dossier backdrop-blur-sm transition-colors hover:bg-cyan-400/15"
            >
              <SparklesIcon className="h-3.5 w-3.5" />
              {isMentorOpen ? 'Hide AI Mentor' : 'AI Mentor'}
            </button>
          )}
          {onManageConnections && (
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                onManageConnections();
              }}
              className="pointer-events-auto inline-flex items-center gap-1.5 rounded-lg border border-amber-dossier/50 bg-obsidian/90 px-3 py-1.5 font-mono text-[11px] font-semibold text-amber-glow shadow-dossier backdrop-blur-sm transition-colors hover:bg-amber-dossier/20"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Manage Connections ({connections.length})
            </button>
          )}
        </div>
      </div>
      )}

      {/* 3D Clue Board Focus Filter Chips (visible when zoomed into the board) */}
      {!directorMode && preset === 'board' && (
        <BoardFilterBar filter={boardFilter} onChangeFilter={setBoardFilter} />
      )}

      {/* Optional 3D Reconstruction Timeline Scrubber */}
      {!directorMode && timelineActive && (
        <TimelineScrubber3D phase={timelinePhase} onChangePhase={setTimelinePhase} />
      )}

      {perfToast && (
        <div
          role="status"
          className="pointer-events-none absolute right-4 bottom-16 z-20 rounded-lg border border-amber-dossier/40 bg-obsidian/90 px-3 py-1.5 font-mono text-[11px] text-amber-glow shadow-dossier"
        >
          Graphics tuned for smooth playback
        </div>
      )}

      {/* Dev / ?debug3d=1 Performance Telemetry Pill */}
      {!directorMode && <SceneTelemetry stats={telemetryStats} />}

      {/* Compact Diegetic Spatial Minimap */}
      {!directorMode && (
        <RoomMinimap
          preset={preset}
          onSelectPreset={selectPreset}
          allInspected={evidence.length > 0 && viewedIds.size >= evidence.length}
        />
      )}

      {/* Unified Bottom-Center Toolbar */}
      {!directorMode && (
      <SceneToolbar
        preset={preset}
        onSelectPreset={selectPreset}
        muted={muted}
        onToggleMute={handleToggleMute}
        quality={quality}
        onChangeQuality={setQuality}
        lightingMood={lightingMood}
        onCycleLightingMood={handleCycleLightingMood}
        timelineActive={timelineActive}
        onToggleTimeline={() => {
          setTimelineActive((prev) => {
            if (prev) setTimelinePhase('all');
            return !prev;
          });
        }}
        showcaseActive={showcaseActive}
        onToggleShowcase={() => setShowcaseActive((prev) => !prev)}
        uvActive={uvActive}
        onToggleUv={() => setUvActive((prev) => !prev)}
        onSwitchTo2D={onFallbackTo2D}
        onRestartTour={onRestartTour}
      />
      )}

      <CanvasErrorBoundary
        onError={() => {
          setContextLost(true);
          onContextLost?.();
        }}
      >
        <Canvas
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none' }}
            dpr={presetConfig.dpr}
            shadows={presetConfig.shadows}
            camera={{ position: CAMERA_PRESETS.overview.position, fov: 45, near: 0.1, far: 40 }}
            gl={{
              antialias: quality !== 'low',
              alpha: false,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.15,
            }}
            onCreated={({ gl }) => {
              const domElement = gl.domElement;
              if (import.meta.env.DEV && typeof window !== 'undefined') {
                window.__CASEZERO_GPU_INFO__ = () => ({ ...gl.info.memory });
              }

              const handleContextLost = (event) => {
                event.preventDefault();
                console.error('WebGL context lost');
                setContextLost(true);
                onContextLost?.();
              };

          const handleContextRestored = () => {
            setContextLost(false);
          };

          domElement.addEventListener('webglcontextlost', handleContextLost);
          domElement.addEventListener('webglcontextrestored', handleContextRestored);

          canvasCleanupRef.current = () => {
            domElement.removeEventListener('webglcontextlost', handleContextLost);
            domElement.removeEventListener('webglcontextrestored', handleContextRestored);
            if (typeof window !== 'undefined' && window.__CASEZERO_GPU_INFO__) {
              delete window.__CASEZERO_GPU_INFO__;
            }
          };
        }}
      >
        <color attach="background" args={[theme.background || '#0d121c']} />
        <fog attach="fog" args={['#0d121c', 7, 18]} />

        <PerformanceGuard
          onDowngrade={() => {
            setHeavyEffects(false);
            setPerfToast(true);
            setTimeout(() => setPerfToast(false), 3500);
          }}
        />
        {isDebug3DEnabled() && <SceneTelemetrySampler onUpdate={setTelemetryStats} />}

        <CameraRig
          preset={preset}
          activeEvidenceId={activeEvidenceId}
          evidence={evidence}
          drawerOffset={isMentorOpen ? 0.65 : 0}
          showcaseActive={showcaseActive}
          onStopShowcase={() => setShowcaseActive(false)}
          onSelectShowcasePreset={(nextPreset) => setPreset(nextPreset)}
          controlsRef={controlsRef}
          transitionKey={transitionKey}
        />

        <Suspense fallback={null}>
          <RoomGeometry
          caseData={caseData}
          evidence={evidence}
          connections={connections}
          viewedIds={viewedIds}
          relevantIds={relevantIds}
          activeEvidenceId={activeEvidenceId}
          hintsUsed={hintsUsed}
          assistMode={assistMode}
          uvActive={uvActive}
          heavyEffects={heavyEffects}
          boardFilter={boardFilter}
          timelinePhase={timelineActive ? timelinePhase : 'all'}
          presetConfig={presetConfig}
          quality={quality}
          lightingMood={lightingMood}
          theme={theme}
          moodConfig={moodConfig}
          onSelectEvidence={onSelectEvidence}
          onFocusBoard={() => selectPreset('board')}
          onFocusDisplay={() => selectPreset('display')}
          isMentorThinking={isMentorThinking}
          isMentorOpen={isMentorOpen}
          onOpenMentor={onOpenMentor}
          isWitnessOpen={isWitnessOpen}
          onOpenWitness={onOpenWitness}
          onChildError={handleChildError}
          onDraggingChange={setBoardDragging}
          />
        </Suspense>

        <OrbitControls
          ref={controlsRef}
          enabled={!boardDragging}
          enableDamping
          dampingFactor={0.07}
          enablePan={false}
          touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE }}
          target={CAMERA_PRESETS.overview.target}
          minDistance={1.6}
          maxDistance={8.5}
          minPolarAngle={0.35}
          maxPolarAngle={Math.PI / 2 - 0.1}
          minAzimuthAngle={-0.95}
          maxAzimuthAngle={0.95}
        />

        <PostFX enabled={quality === 'high' && heavyEffects} />
        </Canvas>
      </CanvasErrorBoundary>
    </div>
  );
}
