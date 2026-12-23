import { Award, Compass, Shield, Sparkles } from 'lucide-react';

export const ASSIST_MODES = [
  {
    id: 'guided',
    label: 'Guided',
    subtitle: 'Beginner Friendly',
    description: 'Up to 3 progressive hints, contradiction micro-pulse enabled, and readiness coaching.',
    icon: Compass,
  },
  {
    id: 'standard',
    label: 'Standard',
    subtitle: 'Default',
    description: 'Up to 3 progressive hints with standard contradiction signals.',
    icon: Shield,
  },
  {
    id: 'expert',
    label: 'Expert',
    subtitle: 'Challenge Run',
    description:
      'Hints disabled for pure independent deduction; contradiction pulses hidden until submission.',
    icon: Award,
  },
];

export function readStoredAssistMode(investigationId) {
  if (!investigationId) return 'standard';
  try {
    const val = localStorage.getItem(`casezero_assist_${investigationId}`);
    return val === 'guided' || val === 'standard' || val === 'expert' ? val : 'standard';
  } catch {
    return 'standard';
  }
}

export function saveAssistMode(investigationId, mode) {
  if (!investigationId) return;
  try {
    localStorage.setItem(`casezero_assist_${investigationId}`, mode);
  } catch {
    // Ignore storage quota errors
  }
}

export default function AssistModeSelector({
  mode = 'standard',
  onChange,
  investigationId = null,
  compact = false,
}) {
  function handleSelect(nextMode) {
    if (investigationId) {
      saveAssistMode(investigationId, nextMode);
    }
    onChange?.(nextMode);
  }

  return (
    <div className="space-y-2">
      <div
        role="group"
        aria-label="Investigation Assist Mode"
        className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-dossier-border bg-obsidian p-1"
      >
        {ASSIST_MODES.map((item) => {
          const active = mode === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              title={`${item.label} (${item.subtitle}): ${item.description}`}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                active
                  ? item.id === 'expert'
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'bg-amber-dossier text-obsidian'
                  : 'text-dossier-muted hover:bg-obsidian-surface hover:text-dossier-text'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{item.label}</span>
              {!compact && (
                <span className="hidden text-[9px] opacity-75 sm:inline">• {item.subtitle}</span>
              )}
            </button>
          );
        })}
      </div>

      {!compact && (
        <p className="text-[11px] text-dossier-dim">
          {ASSIST_MODES.find((m) => m.id === mode)?.description}
          {mode === 'expert' && (
            <span className="ml-1.5 inline-flex items-center gap-1 font-mono text-emerald-400">
              <Sparkles className="h-3 w-3" />
              Targets Independent Thinker badge
            </span>
          )}
        </p>
      )}
    </div>
  );
}
