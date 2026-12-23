import { useState } from 'react';
import { Clock, Eye, HelpCircle, LampDesk, LayoutGrid, Moon, Play, Sliders, Sun, Volume2, VolumeX } from 'lucide-react';
import { CAMERA_PRESETS } from './CameraRig.jsx';
import { LIGHTING_MOODS } from '../../config/roomThemes.js';
import { QUALITY_PRESETS } from '../../hooks/useGraphicsQuality.js';

const SHORTCUTS = [
  { key: '1–4', desc: 'Camera views' },
  { key: 'M', desc: 'Mute / Unmute' },
  { key: 'U', desc: 'UV Focus' },
  { key: 'N', desc: 'Notes panel' },
  { key: 'V', desc: '2D / 3D toggle' },
  { key: 'P', desc: 'Director Mode' },
  { key: 'Esc', desc: 'Close / Overview' },
];

export default function SceneToolbar({
  preset,
  onSelectPreset,
  muted,
  onToggleMute,
  quality,
  onChangeQuality,
  lightingMood = 'noir',
  onCycleLightingMood,
  timelineActive = false,
  onToggleTimeline,
  showcaseActive = false,
  onToggleShowcase,
  uvActive = false,
  onToggleUv,
  onSwitchTo2D,
  onRestartTour,
}) {
  const [showLegend, setShowLegend] = useState(false);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-3">
      {showLegend && (
        <div
          role="dialog"
          aria-label="Keyboard shortcuts"
          className="pointer-events-auto rounded-xl border border-dossier-borderHover bg-obsidian/95 px-4 py-3 shadow-dossier backdrop-blur-md"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-glow">
              Keyboard Shortcuts
            </p>
            {onRestartTour && (
              <button
                type="button"
                onClick={() => {
                  setShowLegend(false);
                  onRestartTour();
                }}
                className="font-mono text-[10px] text-amber-glow underline-offset-2 hover:underline"
              >
                Restart Tour
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-1.5 text-[11px] sm:grid-cols-5">
            {SHORTCUTS.map((item) => (
              <div key={item.key} className="flex items-center gap-1.5">
                <kbd className="rounded border border-dossier-border bg-obsidian-surface px-1.5 py-0.5 font-mono text-[10px] text-amber-glow">
                  {item.key}
                </kbd>
                <span className="text-dossier-muted">{item.desc}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pointer-events-auto flex max-w-[calc(100vw-2rem)] flex-nowrap items-center justify-start gap-1.5 overflow-x-auto rounded-xl border border-dossier-border bg-obsidian/90 p-1.5 shadow-dossier backdrop-blur-md sm:flex-wrap sm:justify-center sm:overflow-visible">
        {/* Camera Presets */}
        <div className="flex shrink-0 flex-nowrap items-center gap-1" role="group" aria-label="Camera views">
          {Object.entries(CAMERA_PRESETS).map(([key, cfg], idx) => (
            <button
              key={key}
              type="button"
              onClick={() => onSelectPreset(key)}
              aria-label={`Switch camera to ${cfg.label} (Shortcut ${idx + 1})`}
              className={`rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 ${
                preset === key
                  ? 'bg-amber-dossier/20 text-amber-glow'
                  : 'text-dossier-muted hover:bg-obsidian-surface hover:text-dossier-text'
              }`}
            >
              {cfg.label}
            </button>
          ))}
        </div>

        <div className="hidden h-4 w-px bg-dossier-border sm:block" />

        {/* Sound Toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 ${
            muted
              ? 'text-dossier-dim hover:bg-obsidian-surface hover:text-dossier-text'
              : 'bg-emerald-500/15 text-emerald-400'
          }`}
          aria-label={muted ? 'Unmute ambient and interaction audio' : 'Mute audio'}
          title={muted ? 'Sound Off' : 'Sound On'}
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          <span className="hidden md:inline">{muted ? 'Muted' : 'Sound'}</span>
        </button>

        {/* Graphics Quality Selector */}
        <div className="inline-flex items-center gap-1 rounded-lg border border-dossier-border bg-obsidian-surface/80 px-2 py-1">
          <Sliders className="h-3 w-3 text-dossier-dim" />
          <select
            aria-label="3D graphics quality"
            value={quality}
            onChange={(e) => onChangeQuality(e.target.value)}
            className="bg-transparent font-mono text-[11px] text-dossier-text focus:outline-none"
          >
            {Object.entries(QUALITY_PRESETS).map(([key, cfg]) => (
              <option key={key} value={key} className="bg-obsidian-surface text-dossier-text">
                {cfg.label}
              </option>
            ))}
          </select>
        </div>

        {/* Lighting Mood Cycle (Noir Night / Gallery Dusk / Forensic Bright) */}
        {onCycleLightingMood && (
          <button
            type="button"
            onClick={onCycleLightingMood}
            aria-label={`Lighting mood: ${LIGHTING_MOODS[lightingMood]?.label ?? 'Noir Night'}`}
            title={`Lighting: ${LIGHTING_MOODS[lightingMood]?.label ?? 'Noir Night'} (click to switch)`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-dossier-border bg-obsidian-surface/80 px-2.5 py-1.5 font-mono text-[11px] font-medium text-amber-glow transition-colors hover:border-dossier-borderHover focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            {lightingMood === 'bright' ? (
              <Sun className="h-3.5 w-3.5" />
            ) : lightingMood === 'dusk' ? (
              <LampDesk className="h-3.5 w-3.5" />
            ) : (
              <Moon className="h-3.5 w-3.5" />
            )}
            <span className="hidden lg:inline">
              {LIGHTING_MOODS[lightingMood]?.label ?? 'Noir Night'}
            </span>
          </button>
        )}

        {/* 3D Timeline Mode Pill */}
        {onToggleTimeline && (
          <button
            type="button"
            onClick={onToggleTimeline}
            aria-label="Toggle 3D reconstruction timeline"
            aria-pressed={timelineActive}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 ${
              timelineActive
                ? 'border-amber-dossier/60 bg-amber-dossier/20 text-amber-glow'
                : 'border-dossier-border bg-obsidian-surface/80 text-dossier-muted hover:text-dossier-text'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Timeline
          </button>
        )}

        {/* UV / Inspection Focus Toggle */}
        {onToggleUv && (
          <button
            type="button"
            onClick={onToggleUv}
            aria-label="Toggle UV forensic clue highlight"
            aria-pressed={uvActive}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 ${
              uvActive
                ? 'border-purple-500/60 bg-purple-500/20 text-purple-300'
                : 'border-dossier-border bg-obsidian-surface/80 text-dossier-muted hover:text-dossier-text'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">UV Focus</span>
          </button>
        )}

        {/* Showcase Tour Toggle */}
        {onToggleShowcase && (
          <button
            type="button"
            onClick={onToggleShowcase}
            aria-label="Toggle 3D showcase camera tour"
            aria-pressed={showcaseActive}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 ${
              showcaseActive
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                : 'border-dossier-border bg-obsidian-surface/80 text-dossier-muted hover:text-dossier-text'
            }`}
          >
            <Play className="h-3 w-3" />
            <span className="hidden lg:inline">{showcaseActive ? 'Touring' : 'Showcase Tour'}</span>
          </button>
        )}

        {/* Shortcut Legend Toggle */}
        <button
          type="button"
          onClick={() => setShowLegend((prev) => !prev)}
          aria-label="Toggle keyboard shortcuts legend"
          aria-expanded={showLegend}
          className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors focus-visible:ring-2 focus-visible:ring-amber-500 ${
            showLegend
              ? 'border-amber-dossier/50 bg-amber-dossier/15 text-amber-glow'
              : 'border-dossier-border bg-obsidian-surface/80 text-dossier-muted hover:text-dossier-text'
          }`}
          title="Keyboard shortcuts (?)"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>

        {/* 2D Quick Switch */}
        {onSwitchTo2D && (
          <button
            type="button"
            onClick={onSwitchTo2D}
            aria-label="Switch to 2D Evidence Room"
            className="inline-flex items-center gap-1.5 rounded-lg border border-dossier-border bg-obsidian-surface/80 px-2.5 py-1.5 font-mono text-[11px] font-medium text-dossier-muted transition-colors hover:border-dossier-borderHover hover:text-dossier-text focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            2D Mode
          </button>
        )}
      </div>
    </div>
  );
}
