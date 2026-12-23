import { useEffect, useMemo, useRef, useState } from 'react';
import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { soundEngine } from '../../utils/soundEngine.js';

/**
 * Live Diegetic CRT / Hologram Desk Monitor using a single CanvasTexture
 * throttled to ~2 FPS (0.5s) for near-zero CPU overhead.
 */
export default function CaseMonitor3D({
  caseId,
  caseTitle = 'Active Investigation',
  viewedCount = 0,
  totalEvidence = 0,
  connectionsCount = 0,
  hintsUsed = 0,
  assistMode = 'standard',
  isMentorThinking = false,
  theme,
  onFocusBoard,
}) {
  const [hovered, setHovered] = useState(false);
  const scanStepRef = useRef(0);
  const elapsedRef = useRef(0);
  const rimLightRef = useRef(null);

  const reducedMotion = useMemo(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  const shortCode = caseId ? `CASE-${String(caseId).slice(-3).toUpperCase()}` : 'CASE-000';
  const accent = isMentorThinking ? '#22D3EE' : theme?.accentColor || '#F59E0B';
  const modeLabel = String(assistMode || 'standard').toUpperCase();

  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 288;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { canvas: c, texture: tex };
  }, []);

  const drawTelemetry = useMemo(() => {
    return (scanPhase) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#070B13';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle CRT scanlines
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let y = 0; y < canvas.height; y += 10) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Animated sweep bar (~2 FPS)
      const sweepY = (scanPhase * 36) % canvas.height;
      const sweepGrad = ctx.createLinearGradient(0, sweepY - 18, 0, sweepY + 18);
      sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
      sweepGrad.addColorStop(0.5, `${accent}22`);
      sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, sweepY - 18, canvas.width, 36);

      // Header bar + Assist Mode badge
      ctx.fillStyle = accent;
      ctx.fillRect(24, 22, 8, 22);
      ctx.font = 'bold 15px monospace';
      ctx.fillStyle = accent;
      ctx.fillText(`${shortCode} // TELEMETRY`, 40, 39);

      ctx.fillStyle = '#111827';
      ctx.fillRect(344, 18, 144, 26);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1;
      ctx.strokeRect(344, 18, 144, 26);
      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = accent;
      ctx.fillText(`MODE: ${modeLabel}`, 356, 35);

      // Case Title
      ctx.font = 'bold 22px sans-serif';
      ctx.fillStyle = '#F3F4F6';
      ctx.fillText(String(caseTitle).slice(0, 34), 24, 82);

      // Divider
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(24, 102, 464, 2);

      // 3 Live Counters
      const stats = [
        { label: 'EVIDENCE', value: `${viewedCount}/${totalEvidence}`, x: 24 },
        { label: 'CLUE LINKS', value: `${connectionsCount}`, x: 192 },
        { label: 'HINTS USED', value: `${hintsUsed}/3`, x: 356 },
      ];

      stats.forEach((stat) => {
        ctx.fillStyle = '#111827';
        ctx.fillRect(stat.x, 122, 134, 86);
        ctx.strokeStyle = '#1F2937';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(stat.x, 122, 134, 86);

        ctx.font = 'bold 11px monospace';
        ctx.fillStyle = '#9CA3AF';
        ctx.fillText(stat.label, stat.x + 12, 146);

        ctx.font = 'bold 28px monospace';
        ctx.fillStyle = accent;
        ctx.fillText(stat.value, stat.x + 12, 188);
      });

      // Bottom status bar with subtle radar dot
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(24, 232, 464, 30);
      ctx.fillStyle = scanPhase % 2 === 0 ? '#10B981' : accent;
      ctx.beginPath();
      ctx.arc(42, 247, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = 'bold 12px monospace';
      ctx.fillStyle = isMentorThinking ? '#67E8F9' : '#34D399';
      ctx.fillText(
        isMentorThinking ? 'AI MENTOR ANALYZING DOSSIER...' : 'CLICK MONITOR TO INSPECT EVIDENCE BOARD',
        58,
        252,
      );

      texture.needsUpdate = true;
    };
  }, [canvas, texture, shortCode, caseTitle, viewedCount, totalEvidence, connectionsCount, hintsUsed, modeLabel, accent, isMentorThinking]);

  useEffect(() => {
    drawTelemetry(scanStepRef.current);
  }, [drawTelemetry]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useFrame((state, delta) => {
    elapsedRef.current += delta;
    if (elapsedRef.current >= 0.5) {
      elapsedRef.current = 0;
      scanStepRef.current += 1;
      drawTelemetry(scanStepRef.current);
    }
    if (rimLightRef.current) {
      const targetIntensity =
        isMentorThinking && !reducedMotion
          ? 0.9 + Math.sin(state.clock.elapsedTime * 5) * 0.45
          : 0.9;
      rimLightRef.current.intensity = THREE.MathUtils.lerp(
        rimLightRef.current.intensity,
        targetIntensity,
        Math.min(1, delta * 6),
      );
    }
  });

  return (
    <group
      position={[0.12, 0.87, -0.28]}
      onClick={(e) => {
        e.stopPropagation();
        soundEngine.play('click');
        onFocusBoard?.();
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
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.3, 0.03, 0.22]} />
        <meshStandardMaterial color="#1F2937" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.16, -0.04]} castShadow>
        <boxGeometry args={[0.06, 0.26, 0.05]} />
        <meshStandardMaterial color="#1F2937" metalness={0.7} roughness={0.35} />
      </mesh>
      <RoundedBox args={[0.96, 0.56, 0.04]} position={[0, 0.42, 0]} radius={0.015} castShadow>
        <meshStandardMaterial color="#111827" metalness={0.45} roughness={0.4} />
      </RoundedBox>

      {/* Live Screen */}
      <mesh position={[0, 0.42, 0.022]}>
        <planeGeometry args={[0.88, 0.48]} />
        <meshStandardMaterial
          map={texture}
          emissiveMap={texture}
          emissive="#FFFFFF"
          emissiveIntensity={0.55}
          roughness={0.08}
          metalness={0.1}
        />
      </mesh>

      {/* Soft Screen Light Bouncing onto Nearby Leather Desk Mat */}
      <pointLight ref={rimLightRef} position={[0, 0.35, 0.28]} intensity={0.9} distance={1.4} color={accent} />

      {hovered && (
        <mesh position={[0, 0.42, 0.019]}>
          <planeGeometry args={[0.92, 0.52]} />
          <meshBasicMaterial color={accent} transparent opacity={0.18} />
        </mesh>
      )}
    </group>
  );
}
