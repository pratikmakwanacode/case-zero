import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Bookmark,
  Calendar,
  CheckCircle2,
  Compass,
  FolderOpen,
  Radar,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { supabase } from '../services/supabaseClient.js';
import { fetchAchievements, fetchBookmarks, fetchDailyCase, fetchRecommendedCase } from '../services/api.js';
import AchievementBadges from '../components/AchievementBadges.jsx';
import { SkeletonBlock } from '../components/Skeleton.jsx';

const CORE_SKILLS = [
  'Critical Thinking',
  'Logical Reasoning',
  'Observation',
  'Problem Solving',
  'Decision Making',
  'Scientific Thinking',
  'Digital Literacy',
];

export default function Dashboard() {
  const { user, profile } = useAuth();
  const { t } = useLanguage();
  const [stats, setStats] = useState({ attempted: 0, completed: 0 });
  const [activeCase, setActiveCase] = useState(null);
  const [recommendation, setRecommendation] = useState(null);
  const [dailyMystery, setDailyMystery] = useState(null);
  const [bookmarkedCases, setBookmarkedCases] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [skills, setSkills] = useState(
    CORE_SKILLS.map((name) => ({ skill_name: name, score: 0, evidence_count: 0 })),
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !user?.id) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    async function loadDashboard() {
      try {
        const [investigationsRes, skillsRes, recRes, dailyRes, achRes, bmRes] = await Promise.all([
          supabase
            .from('investigations')
            .select('id, case_id, status, started_at, cases(id, title, category, difficulty)')
            .eq('user_id', user.id)
            .order('started_at', { ascending: false }),
          supabase
            .from('skill_scores')
            .select('skill_name, score, evidence_count')
            .eq('user_id', user.id),
          fetchRecommendedCase().catch(() => null),
          fetchDailyCase().catch(() => null),
          fetchAchievements().catch(() => null),
          fetchBookmarks().catch(() => null),
        ]);

        if (!isMounted) return;
        setRecommendation(recRes);
        setDailyMystery(dailyRes);
        setAchievements(achRes?.achievements ?? []);
        setBookmarkedCases(bmRes?.cases ?? []);

        const invRows = investigationsRes.data ?? [];
        const attempted = invRows.length;
        const completed = invRows.filter(
          (row) => row.status === 'completed' || row.status === 'submitted',
        ).length;
        const active = invRows.find((row) => row.status === 'active') ?? null;

        setStats({ attempted, completed });
        setActiveCase(active);

        const skillMap = new Map(
          (skillsRes.data ?? []).map((s) => [s.skill_name.toLowerCase(), s]),
        );

        setSkills(
          CORE_SKILLS.map((skillName) => {
            const existing = skillMap.get(skillName.toLowerCase());
            return {
              skill_name: skillName,
              score: existing ? Math.round(Number(existing.score)) : 0,
              evidence_count: existing?.evidence_count ?? 0,
            };
          }),
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const rank = profile?.investigator_rank ?? 'Junior Analyst';
  const displayName = profile?.display_name ?? user?.email?.split('@')[0] ?? 'Investigator';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col justify-between gap-4 border-b border-dossier-border pb-6 sm:flex-row sm:items-end"
      >
        <div>
          <span className="case-badge mb-3">{t('dashboard.badge')}</span>
          <h1 className="text-3xl font-bold tracking-tight text-dossier-text">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1 text-sm text-dossier-muted">
            Resume your open investigation or track practice indicators across core reasoning skills.
          </p>
        </div>

        <Link to="/cases" className="btn-primary shrink-0">
          <FolderOpen className="h-4 w-4" />
          Browse Case Library
        </Link>
      </motion.div>

      {/* Summary Metrics */}
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="dossier-card p-5">
          <div className="flex items-center justify-between text-dossier-dim">
            <span className="font-mono text-[11px] uppercase tracking-wider">{t('dashboard.rank')}</span>
            <Award className="h-4 w-4 text-amber-glow" />
          </div>
          <p className="mt-3 text-xl font-semibold text-dossier-text">{rank}</p>
          <p className="mt-1 font-mono text-[11px] text-dossier-dim">PRACTICE TIER</p>
        </div>

        <div className="dossier-card p-5">
          <div className="flex items-center justify-between text-dossier-dim">
            <span className="font-mono text-[11px] uppercase tracking-wider">{t('dashboard.attempted')}</span>
            <ShieldAlert className="h-4 w-4 text-amber-glow" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-dossier-text">
            {loading ? <SkeletonBlock className="inline-block h-7 w-12" /> : stats.attempted}
          </p>
          <p className="mt-1 font-mono text-[11px] text-dossier-dim">TOTAL DOSSIERS OPENED</p>
        </div>

        <div className="dossier-card p-5">
          <div className="flex items-center justify-between text-dossier-dim">
            <span className="font-mono text-[11px] uppercase tracking-wider">{t('dashboard.completed')}</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-dossier-text">
            {loading ? <SkeletonBlock className="inline-block h-7 w-12" /> : stats.completed}
          </p>
          <p className="mt-1 font-mono text-[11px] text-dossier-dim">VERDICTS SUBMITTED</p>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="mt-8 grid gap-6 lg:grid-cols-5">
        {/* Active & Recommended Case Column */}
        <div className="space-y-6 lg:col-span-2">
          <div className="dossier-card flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
                  {t('dashboard.activeCase')}
                </span>
                {activeCase && (
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-emerald-400">
                    In Progress
                  </span>
                )}
              </div>

              {activeCase ? (
                <div className="mt-5">
                  <h2 className="text-xl font-semibold text-dossier-text">
                    {activeCase.cases?.title ?? 'Open Investigation'}
                  </h2>
                  <p className="mt-1 font-mono text-xs text-dossier-dim">
                    {activeCase.cases?.category ?? 'Case File'} •{' '}
                    {activeCase.cases?.difficulty ?? 'Standard'}
                  </p>
                  <p className="mt-3 text-sm text-dossier-muted">
                    Your notes, clue connections, and mentor log are saved and ready to resume.
                  </p>
                </div>
              ) : (
                <div className="mt-5">
                  <h2 className="text-lg font-semibold text-dossier-text">No active case yet</h2>
                  <p className="mt-2 text-sm leading-relaxed text-dossier-muted">
                    Open the Case Library to start your first mystery and inspect the evidence file.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-dossier-border pt-4">
              {activeCase ? (
                <Link
                  to={`/investigate/${activeCase.case_id}`}
                  className="btn-primary w-full justify-center"
                >
                  Continue Case
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link to="/cases" className="btn-secondary w-full justify-center">
                  Explore Available Cases
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>

          {/* Adaptive Recommended Next Case */}
          {recommendation?.recommended_case && (
            <div className="dossier-card border-amber-dossier/40 bg-amber-dossier/[0.04] p-6">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-amber-glow">
                  <Compass className="h-4 w-4" />
                  Recommended Next Case
                </span>
                <span className="rounded-full border border-amber-dossier/40 bg-amber-dossier/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-amber-glow">
                  {recommendation.recommended_case.difficulty}
                </span>
              </div>

              <h3 className="mt-4 text-lg font-semibold text-dossier-text">
                {recommendation.recommended_case.title}
              </h3>
              <p className="mt-1 font-mono text-xs text-dossier-dim">
                {recommendation.recommended_case.category} • Targets {recommendation.lowest_skill}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-dossier-muted">
                {recommendation.reason}
              </p>

              <Link
                to={`/investigate/${recommendation.recommended_case.id}`}
                className="btn-primary mt-5 w-full justify-center text-xs"
              >
                Start Recommended Case
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {/* Daily Mystery Highlight */}
          {dailyMystery?.case && (
            <div className="dossier-card p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-glow">
                  <Calendar className="h-3.5 w-3.5" />
                  Daily Mystery
                </span>
                <span className="font-mono text-[10px] text-dossier-dim">{dailyMystery.date}</span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-dossier-text">
                {dailyMystery.case.title}
              </h3>
              <p className="mt-1 font-mono text-[11px] text-dossier-dim">
                {dailyMystery.case.category} • {dailyMystery.case.difficulty}
              </p>
              <Link
                to={`/investigate/${dailyMystery.case.id}`}
                className="btn-secondary mt-4 w-full justify-center text-xs"
              >
                Open Daily Mystery
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {/* 7-Skill Snapshot */}
        <div className="dossier-card p-6 lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radar className="h-4 w-4 text-amber-glow" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
                {t('dashboard.skills')}
              </h2>
            </div>
            <Link
              to="/analytics"
              className="font-mono text-[11px] text-amber-glow transition-colors hover:text-amber-300"
            >
              View Analytics →
            </Link>
          </div>

          <div className="mt-5 space-y-3.5">
            {skills.map((skill) => (
              <div key={skill.skill_name}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-dossier-text">{skill.skill_name}</span>
                  <span className="font-mono text-dossier-muted">
                    {skill.score}/100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-obsidian">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-dossier to-amber-glow transition-all duration-500"
                    style={{ width: `${Math.max(0, Math.min(100, skill.score))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-5 font-mono text-[10px] leading-relaxed text-dossier-dim">
            Practice indicators update automatically as you submit verdicts and receive evaluations.
          </p>
        </div>
      </section>

      {bookmarkedCases.length > 0 && (
        <section className="dossier-card mt-8 p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
              <Bookmark className="h-3.5 w-3.5 fill-current" />
              Saved Cases
            </span>
            <span className="font-mono text-[10px] text-dossier-dim">
              {bookmarkedCases.length} PINNED
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {bookmarkedCases.map((item) => (
              <Link
                key={item.id}
                to={`/investigate/${item.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border border-dossier-border bg-obsidian/80 px-3.5 py-2.5 text-xs transition-colors hover:border-amber-dossier/50 hover:text-amber-glow"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-dossier-text">{item.title}</p>
                  <p className="truncate font-mono text-[10px] text-dossier-dim">
                    {item.category} • {item.difficulty}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-amber-glow" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8">
        <AchievementBadges achievements={achievements} />
      </div>
    </div>
  );
}
