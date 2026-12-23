import { Suspense, lazy, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  FileText,
  GraduationCap,
  Info,
  Loader2,
  Plus,
  Users,
} from 'lucide-react';
const CaseGeneratorModal = lazy(() => import('../components/CaseGeneratorModal.jsx'));
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnalyticsSkeleton } from '../components/Skeleton.jsx';
import CohortHeatmap from '../components/CohortHeatmap.jsx';
import {
  createCohort,
  fetchCohortAnalytics,
  fetchEducatorCohorts,
} from '../services/api.js';

function SkillBarTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-lg border border-dossier-borderHover bg-obsidian-surface px-3 py-2 shadow-dossier">
      <p className="text-xs font-semibold text-dossier-text">{row.skill_name}</p>
      <p className="mt-1 font-mono text-xs text-amber-glow">
        Class Avg: {row.average_score} / 100
      </p>
      <p className="mt-0.5 font-mono text-[10px] text-dossier-dim">
        {row.sample_count} {row.sample_count === 1 ? 'student sample' : 'student samples'}
      </p>
      <Suspense fallback={null}>
        <CaseGeneratorModal
          isOpen={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
        />
      </Suspense>
    </div>
  );
}

export default function EducatorDashboard() {
  const [cohorts, setCohorts] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [analytics, setAnalytics] = useState(null);

  const [newCohortName, setNewCohortName] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [loadingCohorts, setLoadingCohorts] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [error, setError] = useState('');
  const [createSuccess, setCreateSuccess] = useState('');
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const trimmedCohortName = newCohortName.trim();
  const isCohortNameValid = trimmedCohortName.length >= 3;
  const showLengthHelper = trimmedCohortName.length > 0 && trimmedCohortName.length < 3;

  useEffect(() => {
    const controller = new AbortController();

    fetchEducatorCohorts(controller.signal)
      .then((res) => {
        const list = res?.cohorts ?? [];
        setCohorts(list);
        if (list.length > 0) {
          setSelectedId(list[0].id);
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message ?? 'Unable to load cohorts.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingCohorts(false);
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setAnalytics(null);
      return undefined;
    }

    const controller = new AbortController();
    setLoadingAnalytics(true);
    setError('');

    fetchCohortAnalytics(selectedId, controller.signal)
      .then((data) => {
        setAnalytics(data);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setError(err.message ?? 'Unable to load cohort analytics.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingAnalytics(false);
      });

    return () => controller.abort();
  }, [selectedId]);

  async function handleCreateCohort(event) {
    event.preventDefault();
    const clean = newCohortName.trim();
    if (clean.length < 3 || creating) {
      return;
    }

    setCreating(true);
    setError('');
    setCreateSuccess('');
    try {
      const res = await createCohort(clean);
      if (res?.cohort) {
        setCohorts((prev) => [res.cohort, ...prev]);
        setSelectedId(res.cohort.id);
        setNewCohortName('');
        setCreateSuccess(
          `Cohort "${res.cohort.name}" created! Invite code: ${res.cohort.join_code || 'ready'}`,
        );
      }
    } catch (err) {
      setError(err.message ?? 'Could not create cohort.');
    } finally {
      setCreating(false);
    }
  }

  async function handleCopyCode(code) {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Fallback ignored if clipboard permissions are blocked
    }
  }

  if (loadingCohorts) {
    return <AnalyticsSkeleton />;
  }

  const activeCohort = cohorts.find((c) => c.id === selectedId) ?? analytics?.cohort ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-dossier-border pb-6 md:flex-row md:items-end">
        <div>
          <span className="case-badge mb-3">
            <GraduationCap className="h-3.5 w-3.5" />
            Educator Console
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-dossier-text">
            Cohort Analytics
          </h1>
          <p className="mt-1 text-sm text-dossier-muted">
            Monitor class-wide reasoning progress and common blind spots without exposing answer keys.
          </p>
        </div>

        {/* Create Cohort & Generate Case from Report */}
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-start">
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="btn-secondary border-sky-500/40 px-3 py-2 text-xs text-sky-300 hover:bg-sky-500/15"
          >
            <FileText className="h-3.5 w-3.5" />
            Generate Case from Report
          </button>
          <form onSubmit={handleCreateCohort} className="w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newCohortName}
                onChange={(e) => {
                  setNewCohortName(e.target.value);
                  if (error) setError('');
                  if (createSuccess) setCreateSuccess('');
                }}
                placeholder="New cohort name..."
                aria-label="New cohort name"
                className="min-w-0 flex-1 rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2 text-xs text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none sm:w-48"
              />
              <button
                type="submit"
                disabled={creating || !isCohortNameValid}
                className="btn-primary shrink-0 px-3.5 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Create Cohort
              </button>
            </div>
            {showLengthHelper && (
              <p className="mt-1 font-mono text-[10px] text-amber-glow/85">
                Enter at least 3 characters
              </p>
            )}
          </form>
        </div>
      </div>

      {createSuccess && (
        <div
          role="status"
          className="mt-6 flex items-center justify-between gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300"
        >
          <div className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            <span>{createSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setCreateSuccess('')}
            className="font-mono text-[10px] text-emerald-300/80 hover:text-emerald-200"
          >
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Cohort Selector + Invite Code */}
      {cohorts.length === 0 ? (
        <div className="dossier-card mt-8 p-10 text-center">
          <Users className="mx-auto h-8 w-8 text-amber-glow" />
          <h2 className="mt-3 text-lg font-semibold text-dossier-text">No cohorts yet</h2>
          <p className="mt-1 text-sm text-dossier-muted">
            Create your first classroom cohort above to generate an invite code for students.
          </p>
        </div>
      ) : (
        <>
          <div className="dossier-card mt-6 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="cohort-selector"
                className="font-mono text-[11px] uppercase tracking-wider text-dossier-dim"
              >
                Active Cohort
              </label>
              <select
                id="cohort-selector"
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="rounded-lg border border-dossier-border bg-obsidian px-3 py-2 text-xs font-medium text-dossier-text focus:border-amber-dossier focus:outline-none"
              >
                {cohorts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {analytics && (
                <span className="font-mono text-xs text-dossier-dim">
                  {analytics.member_count} {analytics.member_count === 1 ? 'STUDENT' : 'STUDENTS'}
                </span>
              )}
            </div>

            {activeCohort?.join_code && (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-dossier-dim">
                  Invite Code:
                </span>
                <code className="rounded border border-amber-dossier/40 bg-amber-dossier/10 px-2.5 py-1 font-mono text-xs font-semibold text-amber-glow">
                  {activeCohort.join_code}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeCohort.join_code)}
                  className="btn-secondary px-2.5 py-1.5 text-xs"
                  aria-label="Copy cohort invite code"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {loadingAnalytics || !analytics ? (
            <div className="mt-8 flex min-h-[240px] items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-amber-glow" />
            </div>
          ) : (
            <>
              {/* 4-Dimension Rubric Averages */}
              <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {(analytics.dimension_averages ?? []).map((dim) => (
                  <div key={dim.dimension} className="dossier-card p-5">
                    <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
                      <span>{dim.dimension}</span>
                      <span>{dim.weight}% WT</span>
                    </div>
                    <p className="mt-3 font-mono text-2xl font-bold text-amber-glow">
                      {dim.average_score}
                      <span className="text-xs font-normal text-dossier-dim"> / 100</span>
                    </p>
                  </div>
                ))}
              </section>

              {/* 7-Skill Grouped Bar Chart + Case Completion */}
              <section className="mt-6 grid gap-6 lg:grid-cols-12">
                <div className="dossier-card p-6 lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
                      Class Average Across 7 Skills
                    </h2>
                    <span className="font-mono text-[10px] text-dossier-dim">0–100 SCALE</span>
                  </div>

                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={analytics.skill_averages ?? []}
                        margin={{ top: 10, right: 12, left: -16, bottom: 32 }}
                      >
                        <CartesianGrid stroke="#1F2937" strokeDasharray="3 3" vertical={false} />
                        <XAxis
                          dataKey="skill_name"
                          interval={0}
                          angle={-22}
                          textAnchor="end"
                          height={60}
                          tick={{ fill: '#9CA3AF', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fill: '#6B7280', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                        />
                        <Tooltip content={<SkillBarTooltip />} cursor={{ fill: 'rgba(245, 158, 11, 0.08)' }} />
                        <Bar dataKey="average_score" fill="#D97706" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Case Completion & Missed Evidence */}
                <div className="space-y-6 lg:col-span-5">
                  <div className="dossier-card p-6">
                    <h2 className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
                      Case Completion Rate
                    </h2>
                    <div className="space-y-3.5">
                      {(analytics.case_completion ?? []).map((item) => (
                        <div key={item.case_id}>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="truncate font-medium text-dossier-text">
                              {item.title}
                            </span>
                            <span className="font-mono text-amber-glow">
                              {item.completion_rate}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-obsidian">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-dossier to-amber-glow"
                              style={{ width: `${item.completion_rate}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="dossier-card p-6">
                    <h2 className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
                      Common Missed Evidence
                    </h2>
                    {(analytics.common_missed_evidence ?? []).length === 0 ? (
                      <p className="text-xs text-dossier-dim">
                        No missed-evidence patterns recorded yet.
                      </p>
                    ) : (
                      <ul className="space-y-2 text-xs">
                        {analytics.common_missed_evidence.map((ev) => (
                          <li
                            key={ev.evidence_id}
                            className="flex items-center justify-between rounded-lg border border-dossier-border bg-obsidian px-3 py-2"
                          >
                            <span className="truncate text-dossier-text">{ev.title}</span>
                            <span className="font-mono text-[11px] text-amber-glow">
                              {ev.missed_count} missed
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </section>

              {/* Student Completion Table */}
              <section className="dossier-card mt-6 overflow-hidden">
                <div className="flex items-center justify-between border-b border-dossier-border px-6 py-4">
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
                    Student Completion Roster
                  </h2>
                  <span className="font-mono text-[11px] text-amber-glow">
                    {(analytics.students ?? []).length} MEMBERS
                  </span>
                </div>

                {(analytics.students ?? []).length === 0 ? (
                  <p className="p-8 text-center text-xs text-dossier-muted">
                    No students have joined this cohort yet. Share invite code{' '}
                    <code className="font-mono text-amber-glow">{activeCohort?.join_code}</code>.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-dossier-border bg-obsidian/70 font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
                        <tr>
                          <th className="px-6 py-3">Investigator</th>
                          <th className="px-4 py-3">Rank</th>
                          <th className="px-4 py-3">Cases Completed</th>
                          <th className="px-6 py-3 text-right">Average Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-dossier-border">
                        {analytics.students.map((st) => (
                          <tr key={st.user_id} className="hover:bg-obsidian-elevated/40">
                            <td className="px-6 py-3.5 font-medium text-dossier-text">
                              {st.display_name}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-[11px] text-dossier-muted">
                              {st.investigator_rank}
                            </td>
                            <td className="px-4 py-3.5 font-mono text-dossier-text">
                              {st.cases_completed}
                            </td>
                            <td className="px-6 py-3.5 text-right font-mono font-semibold text-amber-glow">
                              {st.average_score}/100
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}

      {/* Cohort Mistake Heatmap */}
      {analytics && <CohortHeatmap analytics={analytics} />}

      {/* Disclaimer */}
      <section className="mt-6 rounded-xl border border-dossier-border bg-obsidian-surface/60 p-4">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-glow" />
          <p className="text-xs leading-relaxed text-dossier-muted">
            Skill scores represent rolling platform practice indicators across assigned cases — not
            standardized exams or validated psychological assessments.
          </p>
        </div>
      </section>
      <Suspense fallback={null}>
        <CaseGeneratorModal
          isOpen={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
        />
      </Suspense>
    </div>
  );
}
