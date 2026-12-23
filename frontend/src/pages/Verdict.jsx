import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Loader2,
  Printer,
  Scale,
  Send,
} from 'lucide-react';
import { getEvidenceCode } from '../components/EvidenceCard.jsx';
import BenchmarkCard from '../components/BenchmarkCard.jsx';
import CounterfactualPanel from '../components/CounterfactualPanel.jsx';
import HintInsightCard from '../components/HintInsightCard.jsx';
import HypothesisLog from '../components/HypothesisLog.jsx';
import InvestigatorPath from '../components/InvestigatorPath.jsx';
import MiniDrillCard from '../components/MiniDrillCard.jsx';
import ReadinessMeter from '../components/ReadinessMeter.jsx';
import ReasoningDiffPanel from '../components/ReasoningDiffPanel.jsx';
import ReplayTimeline from '../components/ReplayTimeline.jsx';
import { readSessionTimerSeconds } from '../components/SessionTimer.jsx';
import ShareResultCard from '../components/ShareResultCard.jsx';
import ShareVerdictCard from '../components/ShareVerdictCard.jsx';
import TimelineBuilder from '../components/TimelineBuilder.jsx';
import { SkeletonBlock } from '../components/Skeleton.jsx';
import {
  fetchCaseBenchmarks,
  fetchCaseEvidence,
  fetchInvestigation,
  fetchVerdictEvaluation,
  submitVerdict,
} from '../services/api.js';

export default function Verdict() {
  const { investigationId } = useParams();

  const [investigation, setInvestigation] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [submission, setSubmission] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [counterfactuals, setCounterfactuals] = useState(null);
  const [reasoningDiff, setReasoningDiff] = useState(null);
  const [replayTimeline, setReplayTimeline] = useState([]);
  const [hypothesisSnapshots, setHypothesisSnapshots] = useState([]);
  const [clueConnectionCount, setClueConnectionCount] = useState(0);
  const [benchmarks, setBenchmarks] = useState(null);
  const [hintSummary, setHintSummary] = useState(null);
  const [newlyUnlocked, setNewlyUnlocked] = useState([]);

  const [verdict, setVerdict] = useState('');
  const [explanation, setExplanation] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [confidence, setConfidence] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(`casezero_confidence_${investigationId}`));
      return Number.isFinite(saved) && saved >= 0 && saved <= 100 ? saved : 70;
    } catch {
      return 70;
    }
  });
  const [timelineAccuracy, setTimelineAccuracy] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError('');

      try {
        const res = await fetchVerdictEvaluation(investigationId, controller.signal);
        if (controller.signal.aborted) return;

        setInvestigation(res?.investigation ?? null);
        setSubmission(res?.submission ?? null);
        setEvaluation(res?.evaluation ?? null);
        setCounterfactuals(res?.counterfactuals ?? null);
        setReasoningDiff(res?.reasoning_diff ?? null);
        setReplayTimeline(Array.isArray(res?.replay_timeline) ? res.replay_timeline : []);
        const serverSnaps = Array.isArray(res?.hypothesis_snapshots) ? res.hypothesis_snapshots : [];
        if (serverSnaps.length > 0) {
          setHypothesisSnapshots(serverSnaps);
        } else {
          try {
            const localSnaps = JSON.parse(
              localStorage.getItem(`casezero_hypotheses_${investigationId}`) || '[]',
            );
            if (Array.isArray(localSnaps)) setHypothesisSnapshots(localSnaps);
          } catch {
            // Ignore storage errors
          }
        }
        setHintSummary(res?.evaluation?.feedback?.hint_summary ?? null);

        if (res?.investigation?.case_id) {
          const [evRes, invStateRes, benchRes] = await Promise.all([
            fetchCaseEvidence(res.investigation.case_id, controller.signal),
            fetchInvestigation(investigationId, controller.signal).catch(() => null),
            fetchCaseBenchmarks(res.investigation.case_id, controller.signal).catch(() => null),
          ]);
          if (!controller.signal.aborted) {
            setEvidence(evRes?.evidence ?? []);
            setClueConnectionCount((invStateRes?.clue_connections ?? []).length);
            setBenchmarks(benchRes);
          }
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message ?? 'Could not load verdict dossier.');
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [investigationId]);

  function toggleEvidence(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (verdict.trim().length < 3) {
      setError('Enter a concise final verdict before submitting.');
      return;
    }
    if (explanation.trim().length < 15) {
      setError('Explain your supporting reasoning (at least 15 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const elapsedSeconds = readSessionTimerSeconds(investigationId);
      const res = await submitVerdict(investigationId, {
        verdict: verdict.trim(),
        explanation: explanation.trim(),
        selectedEvidenceIds: [...selectedIds],
        elapsedSeconds,
      });
      setSubmission(res?.submission ?? null);
      setEvaluation(res?.evaluation ?? null);
      setHintSummary(res?.hint_summary ?? res?.evaluation?.feedback?.hint_summary ?? null);
      setNewlyUnlocked(Array.isArray(res?.newly_unlocked) ? res.newly_unlocked : []);
    } catch (err) {
      setError(err.message ?? 'Unable to submit verdict. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-12 sm:px-6">
        <SkeletonBlock className="h-5 w-32" />
        <SkeletonBlock className="h-8 w-72" />
        <div className="dossier-card space-y-4 p-8">
          <SkeletonBlock className="h-10 w-full" />
          <SkeletonBlock className="h-32 w-full" />
          <SkeletonBlock className="h-10 w-44" />
        </div>
      </div>
    );
  }

  if (!investigation) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="dossier-card p-8">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertCircle className="h-5 w-5" />
            <h1 className="text-lg font-semibold">Investigation Not Found</h1>
          </div>
          <p className="mt-3 text-sm text-dossier-muted">
            {error || 'This investigation could not be loaded or you do not have access to it.'}
          </p>
          <Link to="/dashboard" className="btn-primary mt-6 text-xs">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to={`/investigate/${investigation.case_id}`}
          className="no-print inline-flex items-center gap-1.5 font-mono text-xs text-dossier-muted hover:text-dossier-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Investigation Room
        </Link>
        <div className="flex items-center gap-2">
          {submission && (
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print btn-secondary px-3 py-1.5 text-xs"
              aria-label="Print dossier scorecard"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Dossier
            </button>
          )}
          <span className="case-badge">
            <Scale className="h-3.5 w-3.5" />
            {submission ? 'Evaluation Complete' : 'Final Verdict'}
          </span>
        </div>
      </div>

      <h1 className="text-3xl font-bold tracking-tight text-dossier-text">
        {investigation.cases?.title ?? 'Case Verdict'}
      </h1>
      <p className="mt-1 font-mono text-xs text-dossier-dim">
        {investigation.cases?.category} • {investigation.cases?.difficulty}
      </p>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {submission && evaluation ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 space-y-6"
        >
          {/* Newly Unlocked Badges Toast */}
          {newlyUnlocked.length > 0 && (
            <div className="rounded-xl border border-amber-dossier/50 bg-amber-dossier/15 p-4">
              <div className="flex items-center gap-2 text-amber-glow">
                <Award className="h-4 w-4" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Badge{newlyUnlocked.length > 1 ? 's' : ''} Unlocked!
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {newlyUnlocked.map((badge) => (
                  <span
                    key={badge.code}
                    className="rounded-lg border border-amber-dossier/40 bg-obsidian px-3 py-1 text-xs font-medium text-dossier-text"
                  >
                    {badge.title}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Score Card */}
          <div className="dossier-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <span className="font-mono text-xs font-semibold uppercase tracking-wider">
                  Verdict Recorded
                </span>
              </div>
              <p className="mt-2 text-sm text-dossier-muted">{evaluation.feedback?.summary}</p>
            </div>
            <div className="shrink-0 rounded-xl border border-amber-dossier/40 bg-amber-dossier/10 px-6 py-4 text-center">
              <p className="font-mono text-[10px] uppercase tracking-widest text-amber-glow">
                Score
              </p>
              <p className="mt-1 font-mono text-3xl font-bold text-amber-glow">
                {Math.round(Number(evaluation.total_score))}
                <span className="text-sm font-normal text-dossier-muted">/100</span>
              </p>
            </div>
          </div>

          {/* Submitted Verdict */}
          <div className="dossier-card p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
              Your Submitted Conclusion
            </h2>
            <p className="mt-3 text-base font-semibold text-dossier-text">{submission.verdict}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-dossier-muted">
              {submission.explanation}
            </p>
          </div>

          {/* Rubric Breakdown */}
          <div className="dossier-card p-6">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
              Rubric Breakdown
            </h2>
            <div className="mt-4 space-y-4">
              {Object.entries(evaluation.criterion_scores ?? {}).map(([criterion, info]) => {
                const scoreVal = typeof info === 'object' ? Math.round(Number(info.score)) : info;
                return (
                  <div key={criterion}>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="capitalize text-dossier-text">
                        {criterion.replaceAll('_', ' ')}
                      </span>
                      <span className="font-mono font-semibold text-amber-glow">
                        {scoreVal}/100
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-obsidian">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-dossier to-amber-glow"
                        style={{ width: `${Math.max(0, Math.min(100, scoreVal))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Hint Efficiency & Independence Insight Card */}
          <HintInsightCard hintSummary={hintSummary} />

          {/* Targeted 60-Second Mini-Drill */}
          <MiniDrillCard investigationId={investigationId} />

          {/* Anonymous Platform Benchmarks */}
          <BenchmarkCard
            benchmarks={benchmarks}
            userScore={evaluation.total_score}
            userEvidenceCount={(submission.selected_evidence_ids ?? []).length}
            userConnectionsCount={(reasoningDiff?.user_connections ?? []).length || clueConnectionCount}
            userHintsUsed={hintSummary?.hints_used ?? 0}
          />

          {/* Canonical Case Resolution */}
          {evaluation.feedback?.canonical_conclusion && (
            <div className="dossier-card border-amber-dossier/30 bg-amber-dossier/[0.04] p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
                Case Resolution
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-dossier-text">
                {evaluation.feedback.canonical_conclusion}
              </p>
            </div>
          )}

          {/* Post-Case Counterfactual What-If Replay (rendered ONLY after submission) */}
          <CounterfactualPanel
            submittedVerdict={submission.verdict}
            submittedExplanation={submission.explanation}
            counterfactuals={counterfactuals}
            canonicalConclusion={evaluation.feedback?.canonical_conclusion}
          />

          {/* Post-Case Reasoning Graph Comparison (rendered ONLY after submission) */}
          {reasoningDiff && (
            <ReasoningDiffPanel
              evidence={evidence}
              canonicalLinks={reasoningDiff.canonical_links}
              userConnections={reasoningDiff.user_connections}
            />
          )}

          {/* Post-Case Investigation Replay Timeline & Investigator Path */}
          <ReplayTimeline events={replayTimeline} />
          <InvestigatorPath events={replayTimeline} />

          {/* Hypothesis Evolution Log */}
          <HypothesisLog
            snapshots={hypothesisSnapshots}
            finalVerdict={submission.verdict}
          />

          {/* Shareable Verdict Card (1200x630 PNG) & Completion Certificate */}
          <ShareVerdictCard
            caseTitle={investigation.cases?.title ?? 'Case Dossier'}
            totalScore={evaluation.total_score}
            elapsedSeconds={readSessionTimerSeconds(investigationId)}
            hintsUsed={hintSummary?.hints_used ?? 0}
            calibrationLabel={
              Math.abs(confidence - Number(evaluation.total_score || 0)) <= 15
                ? 'Well-Calibrated'
                : confidence > Number(evaluation.total_score || 0) + 15
                  ? 'Overconfident on Red Herring'
                  : 'Underconfident — Trust Your Evidence'
            }
          />

          {/* Shareable Summary Card */}
          <ShareResultCard
            caseTitle={investigation.cases?.title ?? 'Case Dossier'}
            category={investigation.cases?.category ?? 'Investigation'}
            totalScore={evaluation.total_score}
            topSkill={
              investigation.cases?.category === 'Scientific Mystery'
                ? 'Scientific Thinking'
                : investigation.cases?.category === 'Digital Literacy'
                  ? 'Digital Literacy'
                  : 'Logical Reasoning'
            }
          />

          <div className="flex flex-wrap gap-3">
            <Link to="/analytics" className="btn-primary text-xs">
              <BarChart3 className="h-4 w-4" />
              View Updated Skill Analytics
            </Link>
            <Link to="/cases" className="btn-secondary text-xs">
              Browse Next Case
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </motion.div>
      ) : (
        <form onSubmit={handleSubmit} className="dossier-card mt-8 space-y-6 p-6 sm:p-8">
          <ReadinessMeter
            verdict={verdict}
            explanation={explanation}
            selectedEvidenceCount={selectedIds.size}
            clueConnectionCount={clueConnectionCount}
          />

          <div>
            <label
              htmlFor="final-verdict"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-dossier-muted"
            >
              Final Verdict
            </label>
            <input
              id="final-verdict"
              type="text"
              value={verdict}
              onChange={(e) => setVerdict(e.target.value)}
              placeholder="State your core conclusion in one clear sentence..."
              className="w-full rounded-lg border border-dossier-border bg-obsidian px-4 py-3 text-sm text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none focus:ring-1 focus:ring-amber-dossier"
            />
          </div>

          <div>
            <label
              htmlFor="verdict-explanation"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-dossier-muted"
            >
              Evidence-Backed Reasoning
            </label>
            <textarea
              id="verdict-explanation"
              rows={7}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain which evidence supports your conclusion, which alternative hypotheses you ruled out, and why..."
              className="w-full resize-y rounded-lg border border-dossier-border bg-obsidian p-4 text-sm leading-relaxed text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none focus:ring-1 focus:ring-amber-dossier"
            />
          </div>

          {evidence.length > 0 && (
            <div>
              <p className="mb-2 font-mono text-[11px] uppercase tracking-wider text-dossier-muted">
                Supporting Evidence Cited
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {evidence.map((item, idx) => {
                  const selected = selectedIds.has(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleEvidence(item.id)}
                      className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                        selected
                          ? 'border-amber-dossier/60 bg-amber-dossier/15 text-amber-glow'
                          : 'border-dossier-border bg-obsidian text-dossier-muted hover:border-dossier-borderHover hover:text-dossier-text'
                      }`}
                    >
                      <span className="font-mono text-[10px] font-semibold">
                        {getEvidenceCode(item, idx)}
                      </span>
                      <span className="truncate">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Confidence Meter & Timeline Reconstruction */}
          <div className="rounded-xl border border-dossier-border bg-obsidian/70 p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <label
                htmlFor="confidence-slider"
                className="font-mono text-[11px] uppercase tracking-wider text-dossier-muted"
              >
                Confidence Meter — How confident are you?
              </label>
              <span className="font-mono font-semibold text-amber-glow">{confidence}%</span>
            </div>
            <input
              id="confidence-slider"
              type="range"
              min={0}
              max={100}
              value={confidence}
              onChange={(e) => {
                const val = Number(e.target.value);
                setConfidence(val);
                try {
                  localStorage.setItem(`casezero_confidence_${investigationId}`, String(val));
                } catch {
                  // Ignore storage errors
                }
              }}
              className="w-full accent-amber-500"
            />
          </div>

          <TimelineBuilder
            evidence={evidence}
            onOrderChange={(acc) => setTimelineAccuracy(acc)}
          />
          {timelineAccuracy !== null && (
            <p className="font-mono text-[11px] text-dossier-dim">
              Timeline order check: {timelineAccuracy}% chronological alignment
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dossier-border pt-5">
            <p className="text-xs text-dossier-dim">
              Each investigation accepts one final submission.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary px-5 py-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Evaluating...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Final Verdict
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
