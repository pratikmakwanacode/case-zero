import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  FolderOpen,
  Info,
  Radar,
} from 'lucide-react';
import SkillChart from '../components/SkillChart.jsx';
import SkillTimelineChart from '../components/SkillTimelineChart.jsx';
import SkillTranscriptButton from '../components/SkillTranscriptButton.jsx';
import AchievementBadges from '../components/AchievementBadges.jsx';
import BlindSpotAnalytics from '../components/BlindSpotAnalytics.jsx';
import CaseLeaderboard from '../components/CaseLeaderboard.jsx';
import { AnalyticsSkeleton } from '../components/Skeleton.jsx';
import { fetchFunnelAnalytics, fetchSkillAnalytics } from '../services/api.js';

const DEFAULT_SKILLS = [
  'Critical Thinking',
  'Logical Reasoning',
  'Observation',
  'Problem Solving',
  'Decision Making',
  'Scientific Thinking',
  'Digital Literacy',
].map((skill_name) => ({ skill_name, score: 0, evidence_count: 0, updated_at: null }));

function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function Analytics() {
  const [analytics, setAnalytics] = useState({
    investigator_rank: 'Junior Analyst',
    cases_completed: 0,
    average_score: 0,
    skills: DEFAULT_SKILLS,
    history: [],
    achievements: [],
  });
  const [funnel, setFunnel] = useState({
    avg_evidence_viewed: 0,
    avg_clue_connections: 0,
    independent_solve_rate: 0,
    hints_used_rate: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    Promise.all([
      fetchSkillAnalytics(controller.signal),
      fetchFunnelAnalytics(controller.signal).catch(() => null),
    ])
      .then(([data, funnelData]) => {
        if (data) {
          setAnalytics({
            investigator_rank: data.investigator_rank ?? 'Junior Analyst',
            cases_completed: data.cases_completed ?? 0,
            average_score: data.average_score ?? 0,
            skills: Array.isArray(data.skills) && data.skills.length > 0 ? data.skills : DEFAULT_SKILLS,
            history: Array.isArray(data.history) ? data.history : [],
            achievements: Array.isArray(data.achievements) ? data.achievements : [],
          });
        }
        if (funnelData) {
          setFunnel(funnelData);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(
            err.message ??
              'Unable to load skill analytics right now. Ensure the backend API is running.',
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  if (loading) {
    return <AnalyticsSkeleton />;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col justify-between gap-4 border-b border-dossier-border pb-6 sm:flex-row sm:items-end"
      >
        <div>
          <span className="case-badge mb-3">
            <BarChart3 className="h-3.5 w-3.5" />
            Skill Telemetry
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-dossier-text">
            Investigation Analytics
          </h1>
          <p className="mt-1 text-sm text-dossier-muted">
            Track rolling practice indicators across the 7 core reasoning dimensions and review past verdicts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 print:hidden">
          <SkillTranscriptButton analytics={analytics} />
          <Link to="/cases" className="btn-primary shrink-0 text-xs">
            <FolderOpen className="h-4 w-4" />
            Solve Another Case
          </Link>
        </div>
      </motion.div>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 p-3.5 text-xs text-amber-glow">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Metrics */}
      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="dossier-card p-5">
          <div className="flex items-center justify-between text-dossier-dim">
            <span className="font-mono text-[11px] uppercase tracking-wider">Rank</span>
            <Award className="h-4 w-4 text-amber-glow" />
          </div>
          <p className="mt-3 text-xl font-semibold text-dossier-text">
            {analytics.investigator_rank}
          </p>
          <p className="mt-1 font-mono text-[10px] text-dossier-dim">UPDATED ON CASE COMPLETION</p>
        </div>

        <div className="dossier-card p-5">
          <div className="flex items-center justify-between text-dossier-dim">
            <span className="font-mono text-[11px] uppercase tracking-wider">Cases Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-dossier-text">
            {analytics.cases_completed}
          </p>
          <p className="mt-1 font-mono text-[10px] text-dossier-dim">EVALUATED SUBMISSIONS</p>
        </div>

        <div className="dossier-card p-5">
          <div className="flex items-center justify-between text-dossier-dim">
            <span className="font-mono text-[11px] uppercase tracking-wider">Average Score</span>
            <Radar className="h-4 w-4 text-amber-glow" />
          </div>
          <p className="mt-3 font-mono text-2xl font-bold text-amber-glow">
            {analytics.average_score}
            <span className="text-sm font-normal text-dossier-dim"> / 100</span>
          </p>
          <p className="mt-1 font-mono text-[10px] text-dossier-dim">PRACTICE MEAN</p>
        </div>
      </section>

      {/* Radar Chart + Stat Bars */}
      <section className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="dossier-card p-6 lg:col-span-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
              7-Skill Radar Profile
            </h2>
            <span className="font-mono text-[10px] text-dossier-dim">SCALE 0–100</span>
          </div>
          <SkillChart skills={analytics.skills} />
        </div>

        <div className="dossier-card p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
              Breakdown by Dimension
            </h2>
            <span className="font-mono text-[10px] text-dossier-dim">SCORE • SAMPLES</span>
          </div>

          <div className="space-y-4">
            {analytics.skills.map((skill) => (
              <div key={skill.skill_name}>
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-dossier-text">{skill.skill_name}</span>
                  <div className="flex items-center gap-3 font-mono">
                    <span className="text-[10px] text-dossier-dim">
                      n={skill.evidence_count}
                    </span>
                    <span className="w-12 text-right font-semibold text-amber-glow">
                      {skill.score}/100
                    </span>
                  </div>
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
        </div>
      </section>

      {/* Completed Case History */}
      <section className="dossier-card mt-8 overflow-hidden">
        <div className="flex items-center justify-between border-b border-dossier-border px-6 py-4">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Completed Case History
          </h2>
          <span className="font-mono text-[11px] text-amber-glow">
            {analytics.history.length} {analytics.history.length === 1 ? 'CASE' : 'CASES'}
          </span>
        </div>

        {analytics.history.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-dossier-text">No completed investigations yet</p>
            <p className="mt-1.5 text-xs text-dossier-muted">
              Submit a verdict in any dossier to populate your radar chart and evaluation history.
            </p>
            <Link to="/cases" className="btn-secondary mt-5 text-xs">
              Open Case Library
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-dossier-border bg-obsidian/70 font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
                <tr>
                  <th className="px-6 py-3">Case</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Skills Practiced</th>
                  <th className="px-6 py-3 text-right">Evaluation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dossier-border">
                {analytics.history.map((item) => (
                  <tr
                    key={item.investigation_id}
                    className="transition-colors hover:bg-obsidian-elevated/40"
                  >
                    <td className="px-6 py-4 font-medium text-dossier-text">{item.title}</td>
                    <td className="px-4 py-4 font-mono text-[11px] text-dossier-muted">
                      {item.category}
                    </td>
                    <td className="px-4 py-4 font-mono text-[11px] text-dossier-dim">
                      {formatDate(item.completed_at)}
                    </td>
                    <td className="px-4 py-4 font-mono font-semibold text-amber-glow">
                      {item.total_score !== null ? `${item.total_score}/100` : 'Pending'}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1">
                        {(item.skills_practiced ?? []).map((skill) => (
                          <span
                            key={skill}
                            className="rounded border border-dossier-border bg-obsidian px-2 py-0.5 font-mono text-[10px] text-dossier-muted"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        to={`/verdict/${item.investigation_id}`}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-amber-glow hover:text-amber-300"
                      >
                        View Verdict
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cross-Case Progress Timeline */}
      <div className="mt-8">
        <SkillTimelineChart history={analytics.history} />
      </div>

      {/* Investigation Habits Strip */}
      <section className="dossier-card mt-6 p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
            Investigation Habits
          </h2>
          <span className="font-mono text-[10px] text-dossier-dim">PRIVACY-SAFE TELEMETRY</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              Avg. Evidence Inspected
            </span>
            <p className="mt-1 font-mono text-lg font-bold text-dossier-text">
              {funnel.avg_evidence_viewed}{' '}
              <span className="text-xs font-normal text-dossier-dim">items / case</span>
            </p>
          </div>
          <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              Avg. Clue Connections
            </span>
            <p className="mt-1 font-mono text-lg font-bold text-amber-glow">
              {funnel.avg_clue_connections}{' '}
              <span className="text-xs font-normal text-dossier-dim">links / case</span>
            </p>
          </div>
          <div className="rounded-lg border border-dossier-border bg-obsidian/80 p-3.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
              Independent Solves
            </span>
            <p className="mt-1 font-mono text-lg font-bold text-emerald-400">
              {funnel.independent_solve_rate}%{' '}
              <span className="text-xs font-normal text-dossier-dim">
                no-hint ({funnel.hints_used_rate}% guided)
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Practice Badges */}
      <div className="mt-8">
        <AchievementBadges achievements={analytics.achievements} />
      </div>

      {/* Strengths & Blind-Spot Diagnosis */}
      <BlindSpotAnalytics skills={analytics.skills} />

      {/* Opt-In Reasoning Leaderboard */}
      <CaseLeaderboard />

      {/* Transparent Disclaimer */}
      <section className="mt-6 rounded-xl border border-dossier-border bg-obsidian-surface/60 p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-glow" />
          <p className="text-xs leading-relaxed text-dossier-muted">
            <span className="font-semibold text-dossier-text">Practice indicator notice:</span>{' '}
            These scores are rolling platform practice indicators derived from your submitted case
            evaluations. They are intended for self-reflection and skill practice — not validated
            psychological assessments or formal certifications.
          </p>
        </div>
      </section>
    </div>
  );
}
