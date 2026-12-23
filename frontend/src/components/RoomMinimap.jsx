import { useState } from 'react';
import { ChevronDown, ChevronUp, MapPin } from 'lucide-react';

const ZONES = [
  { id: 'board', label: 'Board', x: 60, y: 18, yawDeg: -90 },
  { id: 'display', label: 'Vitrine', x: 24, y: 42, yawDeg: -135 },
  { id: 'desk', label: 'Desk', x: 60, y: 48, yawDeg: -90 },
  { id: 'overview', label: 'Overview', x: 60, y: 76, yawDeg: -90 },
];

/**
 * Compact diegetic spatial minimap (120x90px, hidden on mobile < 768px).
 */
export default function RoomMinimap({
  preset = 'overview',
  onSelectPreset,
  allInspected = false,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const activeZone = ZONES.find((z) => z.id === preset) ?? ZONES[3];

  return (
    <div className="pointer-events-auto absolute left-4 bottom-16 z-10 hidden md:block">
      <div className="overflow-hidden rounded-xl border border-dossier-border bg-obsidian/90 shadow-dossier backdrop-blur-md">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="flex w-full items-center justify-between gap-2 px-2.5 py-1 font-mono text-[9px] uppercase tracking-wider text-dossier-muted hover:text-dossier-text"
          aria-expanded={!collapsed}
          aria-label="Toggle spatial room minimap"
        >
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-2.5 w-2.5 text-amber-glow" />
            Room Map
          </span>
          {collapsed ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
        </button>

        {!collapsed && (
          <svg
            width="120"
            height="90"
            viewBox="0 0 120 90"
            className="block border-t border-dossier-border/60 bg-slate-950/70"
            role="img"
            aria-label="Top-down room schematic"
          >
            {/* Room outline */}
            <rect
              x="8"
              y="8"
              width="104"
              height="74"
              rx="4"
              fill="none"
              stroke="#1F2937"
              strokeWidth="1.5"
            />
            {/* Desk silhouette */}
            <rect x="38" y="40" width="44" height="16" rx="2" fill="#1E293B" stroke="#334155" />
            {/* Board silhouette */}
            <rect x="34" y="12" width="52" height="5" rx="1" fill="#334155" />
            {/* Vitrine silhouette */}
            <rect x="16" y="34" width="14" height="14" rx="2" fill="#1E293B" stroke="#334155" />

            {/* Live directional camera cone */}
            <polygon
              points={`${activeZone.x},${activeZone.y} ${activeZone.x - 12},${activeZone.y - 20} ${activeZone.x + 12},${activeZone.y - 20}`}
              fill="rgba(245, 158, 11, 0.16)"
            />

            {/* Clickable zone dots */}
            {ZONES.map((zone) => {
              const isActive = preset === zone.id;
              const fillColor = allInspected
                ? '#10B981'
                : isActive
                  ? '#F59E0B'
                  : '#D97706';

              return (
                <g
                  key={zone.id}
                  onClick={() => onSelectPreset?.(zone.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={zone.x}
                    cy={zone.y}
                    r={isActive ? 5.5 : 4}
                    fill={fillColor}
                    stroke={isActive ? '#FEF3C7' : '#0B0F17'}
                    strokeWidth="1.5"
                  />
                  <title>{zone.label}</title>
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
