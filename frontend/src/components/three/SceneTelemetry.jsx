import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

export function isDebug3DEnabled() {
  if (import.meta.env.DEV) return true;
  if (typeof window !== 'undefined' && window.location.search.includes('debug3d=1')) {
    return true;
  }
  return false;
}

/**
 * Inside-<Canvas> sampler computing a 60-frame rolling FPS window
 * and gl.info render/memory stats every 0.5s.
 */
export function SceneTelemetrySampler({ onUpdate }) {
  const { gl } = useThree();
  const frameTimes = useRef([]);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (delta > 0 && delta < 0.25) {
      frameTimes.current.push(delta);
      if (frameTimes.current.length > 60) {
        frameTimes.current.shift();
      }
    }

    elapsed.current += delta;
    if (elapsed.current >= 0.5 && frameTimes.current.length > 0) {
      elapsed.current = 0;
      const avgDelta =
        frameTimes.current.reduce((sum, d) => sum + d, 0) / frameTimes.current.length;
      const fps = Math.round(1 / Math.max(0.001, avgDelta));
      onUpdate?.({
        fps,
        dpr: Number(gl.getPixelRatio().toFixed(2)),
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      });
    }
  });

  return null;
}

/**
 * Floating dev/debug3d=1 telemetry pill. Renders nothing in production unless ?debug3d=1.
 */
export default function SceneTelemetry({ stats }) {
  if (!isDebug3DEnabled() || !stats) return null;

  const dotColor =
    stats.fps >= 50
      ? 'bg-emerald-400'
      : stats.fps >= 35
        ? 'bg-amber-400'
        : 'bg-rose-500';

  return (
    <div
      aria-label="3D Performance Telemetry"
      className="pointer-events-none absolute right-4 bottom-16 z-20 flex items-center gap-2 rounded-lg border border-dossier-border bg-obsidian/90 px-2.5 py-1 font-mono text-[10px] text-dossier-muted shadow-dossier backdrop-blur-md"
    >
      <span className={`h-2 w-2 rounded-full ${dotColor}`} />
      <span className="font-semibold text-dossier-text">{stats.fps} FPS</span>
      <span>• DPR {stats.dpr}</span>
      <span className="hidden sm:inline">
        • {stats.drawCalls} calls • {stats.triangles} tris • {stats.geometries}G/{stats.textures}T
      </span>
    </div>
  );
}
