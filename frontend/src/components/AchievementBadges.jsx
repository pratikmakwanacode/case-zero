import { Award, Compass, FileCheck, Flame, GitBranch, Layers, Lock } from 'lucide-react';

const ICON_MAP = {
  Award,
  FileCheck,
  Compass,
  GitBranch,
  Layers,
  Flame,
};

export const DEFAULT_ACHIEVEMENTS = [
  {
    code: 'FIRST_CASE',
    title: 'First Case Closed',
    description: 'Submitted your first evidence-backed verdict in CASE ZERO.',
    icon: 'Award',
    category: 'Milestone',
    unlocked: false,
  },
  {
    code: 'EVIDENCE_HUNTER',
    title: 'Evidence First',
    description: 'Cited 100% of required key evidence items in a case submission.',
    icon: 'FileCheck',
    category: 'Rigor',
    unlocked: false,
  },
  {
    code: 'NO_HINT_SOLVER',
    title: 'Independent Thinker',
    description: 'Closed a case without requesting any progressive hints.',
    icon: 'Compass',
    category: 'Autonomy',
    unlocked: false,
  },
  {
    code: 'CLUE_CONNECTOR',
    title: 'Pattern Finder',
    description: 'Mapped 3 or more clue relationships on the Evidence Board.',
    icon: 'GitBranch',
    category: 'Synthesis',
    unlocked: false,
  },
  {
    code: 'MULTI_CATEGORY',
    title: 'Cross-Disciplinary Analyst',
    description: 'Completed investigations across 2 or more mystery categories.',
    icon: 'Layers',
    category: 'Breadth',
    unlocked: false,
  },
  {
    code: 'CONSISTENT_STREAK',
    title: 'Dedicated Investigator',
    description: 'Practiced investigative reasoning across 3 consecutive UTC days.',
    icon: 'Flame',
    category: 'Consistency',
    unlocked: false,
  },
];

export default function AchievementBadges({ achievements = [] }) {
  const list = achievements.length > 0 ? achievements : DEFAULT_ACHIEVEMENTS;
  const unlockedCount = list.filter((a) => a.unlocked).length;

  return (
    <section className="dossier-card p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Practice Badges
          </h2>
          <p className="mt-1 text-xs text-dossier-dim">
            Earned through evidence rigor, independent reasoning, and consistent practice.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-amber-glow">
          {unlockedCount} / {list.length}
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((badge) => {
          const Icon = ICON_MAP[badge.icon] ?? Award;
          const isUnlocked = Boolean(badge.unlocked);

          return (
            <div
              key={badge.code}
              className={`rounded-xl border p-4 transition-colors ${
                isUnlocked
                  ? 'border-amber-dossier/50 bg-amber-dossier/[0.08]'
                  : 'border-dossier-border bg-obsidian/70 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                    isUnlocked
                      ? 'border-amber-dossier/50 bg-amber-dossier/15 text-amber-glow'
                      : 'border-dossier-border bg-obsidian-surface text-dossier-dim'
                  }`}
                >
                  {isUnlocked ? <Icon className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                </div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
                  {badge.category}
                </span>
              </div>

              <h3 className="mt-3 text-sm font-semibold text-dossier-text">{badge.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-dossier-muted">
                {badge.description}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
