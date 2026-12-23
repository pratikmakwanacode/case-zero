import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Eye,
  FilePlus2,
  FileText,
  Loader2,
  Plus,
  Rocket,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
const CaseGeneratorModal = lazy(() => import('../components/CaseGeneratorModal.jsx'));
import CaseCard from '../components/CaseCard.jsx';
import AiTelemetryBadge from '../components/AiTelemetryBadge.jsx';
import { EvidenceTypeIcon, getEvidenceCode } from '../components/EvidenceCard.jsx';
import {
  createDraftCase,
  fetchAdminSystemStatus,
  generateAiDraftCase,
  publishCase,
  saveCaseEvidence,
  saveCaseRubric,
} from '../services/api.js';

const STEPS = [
  { id: 1, title: 'Case Details' },
  { id: 2, title: 'Evidence Builder' },
  { id: 3, title: 'Rubric & Hint Ladder' },
  { id: 4, title: 'Validate & Publish' },
];

const CATEGORIES = ['Logical Mystery', 'Scientific Mystery', 'Digital Literacy'];
const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
const EVIDENCE_TYPES = [
  'document',
  'log',
  'email',
  'report',
  'record',
  'transcript',
  'data',
  'timeline',
];

const INITIAL_EVIDENCE = [
  { title: 'Access Log', evidence_type: 'log', content: '' },
  { title: 'Inspection Report', evidence_type: 'report', content: '' },
  { title: 'Witness Statement', evidence_type: 'transcript', content: '' },
  { title: 'Policy / Maintenance Record', evidence_type: 'document', content: '' },
];

const INITIAL_CRITERIA = [
  { criterion: 'verdict_accuracy', weight: 30, signalsText: '' },
  { criterion: 'evidence_usage', weight: 30, signalsText: '' },
  { criterion: 'logical_reasoning', weight: 25, signalsText: '' },
  { criterion: 'explanation_quality', weight: 15, signalsText: '' },
];

export default function AdminStudio() {
  const [step, setStep] = useState(1);
  const [draftCaseId, setDraftCaseId] = useState(null);
  const [publishedCase, setPublishedCase] = useState(null);

  // Step 1: Case Details
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Logical Mystery');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [briefing, setBriefing] = useState('');
  const [objective, setObjective] = useState('');

  // Step 2: Evidence Builder
  const [evidenceItems, setEvidenceItems] = useState(INITIAL_EVIDENCE);

  // Step 3: Rubric & Hints
  const [criteria, setCriteria] = useState(INITIAL_CRITERIA);
  const [expectedConclusion, setExpectedConclusion] = useState('');
  const [alternativesText, setAlternativesText] = useState('');
  const [hints, setHints] = useState({ 1: '', 2: '', 3: '' });

  const [saving, setSaving] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [aiTopic, setAiTopic] = useState('');
  const [aiCategory, setAiCategory] = useState('Logical Mystery');
  const [aiDifficulty, setAiDifficulty] = useState('Intermediate');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [systemStatus, setSystemStatus] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchAdminSystemStatus(controller.signal)
      .then((data) => {
        if (data) setSystemStatus(data);
      })
      .catch(() => {
        // Non-blocking status probe
      });
    return () => controller.abort();
  }, []);

  const weightSum = useMemo(
    () => criteria.reduce((sum, item) => sum + (Number(item.weight) || 0), 0),
    [criteria],
  );
  const isWeightValid = Math.abs(weightSum - 100) < 0.01;
  const filledEvidenceCount = useMemo(
    () => evidenceItems.filter((item) => item.title.trim() && item.content.trim().length >= 5).length,
    [evidenceItems],
  );
  const allHintsReady = Boolean(hints[1].trim() && hints[2].trim() && hints[3].trim());
  const readyToPublish =
    Boolean(draftCaseId) &&
    filledEvidenceCount >= 4 &&
    isWeightValid &&
    allHintsReady &&
    expectedConclusion.trim().length >= 10;

  async function handleSaveDetails(event) {
    event.preventDefault();
    setError('');
    setStatusMessage('');

    if (title.trim().length < 3) {
      setError('Case title must be at least 3 characters.');
      return;
    }
    if (briefing.trim().length < 20) {
      setError('Briefing must be at least 20 characters.');
      return;
    }
    if (objective.trim().length < 10) {
      setError('Objective must be at least 10 characters.');
      return;
    }

    setSaving(true);
    try {
      if (!draftCaseId) {
        const res = await createDraftCase({
          title: title.trim(),
          category,
          difficulty,
          briefing: briefing.trim(),
          objective: objective.trim(),
        });
        setDraftCaseId(res.case.id);
        setStatusMessage('Draft case created.');
      }
      setStep(2);
    } catch (err) {
      setError(err.message ?? 'Could not create draft case.');
    } finally {
      setSaving(false);
    }
  }

  function moveEvidence(index, direction) {
    setEvidenceItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [removed] = next.splice(index, 1);
      next.splice(target, 0, removed);
      return next;
    });
  }

  function updateEvidence(index, field, value) {
    setEvidenceItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
  }

  async function handleSaveEvidence(event) {
    event.preventDefault();
    setError('');
    setStatusMessage('');

    if (!draftCaseId) {
      setError('Save Case Details first to initialize a draft.');
      return;
    }
    if (filledEvidenceCount < 4) {
      setError('Add at least 4 complete evidence items (title + content) before continuing.');
      return;
    }

    setSaving(true);
    try {
      const payload = evidenceItems.map((item, idx) => ({
        title: item.title.trim(),
        evidence_type: item.evidence_type,
        content: item.content.trim(),
        display_order: idx + 1,
      }));
      await saveCaseEvidence(draftCaseId, payload);
      setStatusMessage('Evidence items saved.');
      setStep(3);
    } catch (err) {
      setError(err.message ?? 'Could not save evidence items.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveRubric(event) {
    event.preventDefault();
    setError('');
    setStatusMessage('');

    if (!draftCaseId) {
      setError('Save Case Details first.');
      return;
    }
    if (!isWeightValid) {
      setError(`Rubric weights must sum to exactly 100% (currently ${weightSum}%).`);
      return;
    }
    if (expectedConclusion.trim().length < 10) {
      setError('Enter an expected conclusion (at least 10 characters).');
      return;
    }
    if (!allHintsReady) {
      setError('Provide all 3 progressive hints (Levels 1, 2, and 3).');
      return;
    }

    setSaving(true);
    try {
      await saveCaseRubric(draftCaseId, {
        criteria: criteria.map((c) => ({
          criterion: c.criterion.trim(),
          weight: Number(c.weight),
          expected_signals: c.signalsText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        })),
        expected_conclusion: expectedConclusion.trim(),
        acceptable_alternatives: alternativesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        progressive_hints: [
          { level: 1, hint: hints[1].trim() },
          { level: 2, hint: hints[2].trim() },
          { level: 3, hint: hints[3].trim() },
        ],
      });
      setStatusMessage('Rubric & Hint Ladder saved.');
      setStep(4);
    } catch (err) {
      setError(err.message ?? 'Could not save rubric & hints.');
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerateAiDraft(event) {
    event.preventDefault();
    if (aiTopic.trim().length < 5) {
      setError('Enter a topic (at least 5 characters) to generate a draft.');
      return;
    }

    setGeneratingAi(true);
    setError('');
    setStatusMessage('');

    try {
      const res = await generateAiDraftCase({
        topic: aiTopic.trim(),
        category: aiCategory,
        difficulty: aiDifficulty,
      });

      const created = res?.case;
      const ev = res?.evidence ?? [];
      const rubrics = res?.rubrics ?? [];
      const meta = res?.generated_meta ?? {};

      if (created) {
        setDraftCaseId(created.id);
        setTitle(created.title);
        setCategory(created.category);
        setDifficulty(created.difficulty);
        setBriefing(created.briefing);
        setObjective(created.objective);
      }

      if (ev.length > 0) {
        setEvidenceItems(
          ev.map((item) => ({
            title: item.title,
            evidence_type: item.evidence_type,
            content: item.content,
          })),
        );
      }

      if (rubrics.length > 0) {
        setCriteria(
          rubrics.map((r) => ({
            criterion: r.criterion,
            weight: r.weight,
            signalsText: Array.isArray(r.expected_signals) ? r.expected_signals.join(', ') : '',
          })),
        );
      }

      setExpectedConclusion(meta.expected_conclusion ?? '');
      setAlternativesText(
        Array.isArray(meta.acceptable_alternatives)
          ? meta.acceptable_alternatives.join('\n')
          : '',
      );

      const hintsMap = { 1: '', 2: '', 3: '' };
      for (const h of meta.progressive_hints ?? []) {
        if (h?.level && h?.hint) hintsMap[h.level] = h.hint;
      }
      setHints(hintsMap);

      setAiModalOpen(false);
      setAiTopic('');
      setStep(1);
      setStatusMessage(
        'AI draft generated and saved as status="draft". Review all 4 steps before publishing.',
      );
    } catch (err) {
      setError(err.message ?? 'Could not generate AI draft.');
    } finally {
      setGeneratingAi(false);
    }
  }

  async function handlePublish() {
    if (!draftCaseId) return;
    setError('');
    setStatusMessage('');
    setSaving(true);

    try {
      const res = await publishCase(draftCaseId);
      setPublishedCase(res.case);
      setStatusMessage('Case published to the live Case Library.');
    } catch (err) {
      setError(err.message ?? 'Publish validation failed.');
    } finally {
      setSaving(false);
    }
  }

  const previewDossier = {
    id: draftCaseId ?? '00000000-0000-4000-8000-000000000new',
    title: title || 'Untitled Case Dossier',
    category,
    difficulty,
    briefing: briefing || 'Case briefing preview will appear here as you type...',
    objective: objective || 'Investigation objective preview...',
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-dossier-border pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="case-badge mb-3">
            <ShieldAlert className="h-3.5 w-3.5" />
            Admin Authoring
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-dossier-text">
            Case Authoring Studio
          </h1>
          <p className="mt-1 text-sm text-dossier-muted">
            Create, validate, and publish new mystery dossiers without writing SQL manually.
          </p>
        </div>

        {/* Real-time validation badges + AI Generate */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setAiModalOpen(true)}
            className="btn-secondary border-amber-dossier/40 px-3 py-1.5 font-sans text-xs text-amber-glow hover:bg-amber-dossier/15"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Generate Draft with AI
          </button>
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="btn-secondary border-sky-500/40 px-3 py-1.5 font-sans text-xs text-sky-300 hover:bg-sky-500/15"
          >
            <FileText className="h-3.5 w-3.5" />
            Generate Case from Report
          </button>
          <AiTelemetryBadge telemetry={systemStatus?.ai_gateway?.telemetry} />
          <span
            className={`rounded-full border px-3 py-1 ${
              filledEvidenceCount >= 4
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-dossier-border bg-obsidian-surface text-dossier-dim'
            }`}
          >
            EVIDENCE: {filledEvidenceCount}/4+
          </span>
          <span
            className={`rounded-full border px-3 py-1 ${
              isWeightValid
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-amber-dossier/40 bg-amber-dossier/10 text-amber-glow'
            }`}
          >
            WEIGHTS: {weightSum}/100
          </span>
          <span
            className={`rounded-full border px-3 py-1 ${
              allHintsReady
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-dossier-border bg-obsidian-surface text-dossier-dim'
            }`}
          >
            HINTS: {[1, 2, 3].filter((l) => hints[l].trim()).length}/3
          </span>
        </div>
      </div>

      {/* Compact Admin System Status Strip */}
      {systemStatus && (
        <div
          aria-label="System Status"
          className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-dossier-border bg-obsidian-surface/70 px-4 py-2.5 font-mono text-[11px]"
        >
          <span className="text-dossier-dim">SYSTEM STATUS:</span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            API: {systemStatus.server?.status ?? 'ok'} ({systemStatus.server?.uptime_seconds ?? 0}s)
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${
              systemStatus.database?.connected
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-dossier/40 bg-amber-dossier/10 text-amber-glow'
            }`}
          >
            DB: {systemStatus.database?.connected ? 'Connected' : 'Unconfigured'} •{' '}
            {systemStatus.database?.published_cases ?? 0} Cases
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 ${
              systemStatus.ai_gateway?.configured
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                : 'border-amber-dossier/40 bg-amber-dossier/10 text-amber-glow'
            }`}
          >
            AI: {systemStatus.ai_gateway?.configured ? systemStatus.ai_gateway.model_alias : 'Fallback Only'} • 24h Fallbacks:{' '}
            {systemStatus.ai_gateway?.recent_fallback_count_24h ?? 0}
          </span>
        </div>
      )}

      {/* Stepper */}
      <nav className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Authoring steps">
        {STEPS.map((item) => {
          const active = step === item.id;
          const completed = step > item.id || Boolean(publishedCase);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(item.id)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                active
                  ? 'border-amber-dossier/50 bg-amber-dossier/15 text-amber-glow'
                  : completed
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-dossier-border bg-obsidian-surface text-dossier-muted hover:text-dossier-text'
              }`}
            >
              <span className="font-mono text-[10px]">0{item.id}</span>
              <span className="truncate">{item.title}</span>
            </button>
          );
        })}
      </nav>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {statusMessage && !error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-300">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Wizard Form */}
        <section className="lg:col-span-7">
          {step === 1 && (
            <form onSubmit={handleSaveDetails} className="dossier-card space-y-4 p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
                Step 1 — Case Details
              </h2>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                  Case Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., The Midnight Telemetry Drift"
                  className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2.5 text-sm text-dossier-text focus:border-amber-dossier focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2.5 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                    Difficulty
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value)}
                    className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2.5 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                  >
                    {DIFFICULTIES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                  Case Briefing
                </label>
                <textarea
                  rows={4}
                  value={briefing}
                  onChange={(e) => setBriefing(e.target.value)}
                  placeholder="Set the scene and describe the mystery without giving away the answer..."
                  className="w-full rounded-lg border border-dossier-border bg-obsidian p-3 text-sm text-dossier-text focus:border-amber-dossier focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                  Investigation Objective
                </label>
                <textarea
                  rows={2}
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  placeholder="What must the investigator prove in their final verdict?"
                  className="w-full rounded-lg border border-dossier-border bg-obsidian p-3 text-sm text-dossier-text focus:border-amber-dossier focus:outline-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button type="submit" disabled={saving} className="btn-primary text-xs">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <FilePlus2 className="h-4 w-4" />}
                  {draftCaseId ? 'Continue to Evidence' : 'Create Draft & Continue'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleSaveEvidence} className="dossier-card space-y-4 p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
                  Step 2 — Evidence Builder
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setEvidenceItems((prev) => [
                      ...prev,
                      { title: '', evidence_type: 'document', content: '' },
                    ])
                  }
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Evidence
                </button>
              </div>

              <div className="space-y-4">
                {evidenceItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-dossier-border bg-obsidian/80 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-amber-glow">
                        {getEvidenceCode({ display_order: idx + 1 }, idx)}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveEvidence(idx, -1)}
                          disabled={idx === 0}
                          className="rounded border border-dossier-border p-1 text-dossier-muted hover:text-dossier-text disabled:opacity-40"
                          aria-label="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveEvidence(idx, 1)}
                          disabled={idx === evidenceItems.length - 1}
                          className="rounded border border-dossier-border p-1 text-dossier-muted hover:text-dossier-text disabled:opacity-40"
                          aria-label="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEvidenceItems((prev) => prev.filter((_, i) => i !== idx))
                          }
                          disabled={evidenceItems.length <= 1}
                          className="rounded border border-dossier-border p-1 text-dossier-muted hover:text-rose-400 disabled:opacity-40"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateEvidence(idx, 'title', e.target.value)}
                        placeholder="Evidence title"
                        className="sm:col-span-2 rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                      />
                      <select
                        value={item.evidence_type}
                        onChange={(e) => updateEvidence(idx, 'evidence_type', e.target.value)}
                        className="rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                      >
                        {EVIDENCE_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                    </div>

                    <textarea
                      rows={3}
                      value={item.content}
                      onChange={(e) => updateEvidence(idx, 'content', e.target.value)}
                      placeholder="Full log lines, transcript, or artifact text..."
                      className="w-full rounded-lg border border-dossier-border bg-obsidian-surface p-3 font-mono text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button type="button" onClick={() => setStep(1)} className="btn-secondary text-xs">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <button type="submit" disabled={saving} className="btn-primary text-xs">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Evidence & Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleSaveRubric} className="dossier-card space-y-5 p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
                  Step 3 — Rubric & Hint Ladder
                </h2>
                <span
                  className={`font-mono text-xs font-semibold ${
                    isWeightValid ? 'text-emerald-400' : 'text-amber-glow'
                  }`}
                >
                  Total Weight: {weightSum}/100
                </span>
              </div>

              <div className="space-y-3">
                {criteria.map((c, idx) => (
                  <div
                    key={idx}
                    className="grid gap-3 rounded-lg border border-dossier-border bg-obsidian/80 p-3 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      value={c.criterion}
                      onChange={(e) =>
                        setCriteria((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, criterion: e.target.value } : row,
                          ),
                        )
                      }
                      placeholder="criterion_key"
                      className="sm:col-span-4 rounded border border-dossier-border bg-obsidian-surface px-2.5 py-2 font-mono text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={c.weight}
                      onChange={(e) =>
                        setCriteria((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, weight: e.target.value } : row,
                          ),
                        )
                      }
                      className="sm:col-span-2 rounded border border-dossier-border bg-obsidian-surface px-2.5 py-2 font-mono text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                    />
                    <input
                      type="text"
                      value={c.signalsText}
                      onChange={(e) =>
                        setCriteria((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, signalsText: e.target.value } : row,
                          ),
                        )
                      }
                      placeholder="Comma-separated expected signals (e.g., humidity, cw-884)"
                      className="sm:col-span-6 rounded border border-dossier-border bg-obsidian-surface px-2.5 py-2 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                  Expected Conclusion (Private)
                </label>
                <textarea
                  rows={3}
                  value={expectedConclusion}
                  onChange={(e) => setExpectedConclusion(e.target.value)}
                  placeholder="Canonical explanation revealed only after verdict submission..."
                  className="w-full rounded-lg border border-dossier-border bg-obsidian p-3 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                  Acceptable Alternatives (One per line, optional)
                </label>
                <textarea
                  rows={2}
                  value={alternativesText}
                  onChange={(e) => setAlternativesText(e.target.value)}
                  placeholder="Alternative valid phrasing..."
                  className="w-full rounded-lg border border-dossier-border bg-obsidian p-3 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                />
              </div>

              <div className="space-y-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                  Progressive Hint Ladder (Levels 1–3)
                </p>
                {[1, 2, 3].map((level) => (
                  <div key={level}>
                    <label className="mb-1 block font-mono text-[10px] text-amber-glow">
                      Hint Level {level}
                    </label>
                    <input
                      type="text"
                      value={hints[level]}
                      onChange={(e) =>
                        setHints((prev) => ({ ...prev, [level]: e.target.value }))
                      }
                      placeholder={
                        level === 1
                          ? 'Broad directional nudge...'
                          : level === 2
                            ? 'Point toward a specific evidence artifact...'
                            : 'Highlight a clue relationship without giving the verdict...'
                      }
                      className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button type="button" onClick={() => setStep(2)} className="btn-secondary text-xs">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
                <button type="submit" disabled={saving} className="btn-primary text-xs">
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Rubric & Continue
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}

          {step === 4 && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="dossier-card space-y-5 p-6"
            >
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-amber-glow">
                Step 4 — Validate & Publish
              </h2>

              <ul className="space-y-2.5 text-xs">
                {[
                  { ok: Boolean(draftCaseId), label: 'Draft case record initialized' },
                  {
                    ok: filledEvidenceCount >= 4,
                    label: `At least 4 evidence items (${filledEvidenceCount} ready)`,
                  },
                  {
                    ok: isWeightValid,
                    label: `Rubric weights sum to 100% (${weightSum}/100)`,
                  },
                  {
                    ok: expectedConclusion.trim().length >= 10,
                    label: 'Expected conclusion provided',
                  },
                  {
                    ok: allHintsReady,
                    label: 'All 3 progressive hints (Levels 1–3) defined',
                  },
                ].map((check) => (
                  <li
                    key={check.label}
                    className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 ${
                      check.ok
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border-dossier-border bg-obsidian text-dossier-muted'
                    }`}
                  >
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        check.ok ? 'text-emerald-400' : 'text-dossier-dim'
                      }`}
                    />
                    <span>{check.label}</span>
                  </li>
                ))}
              </ul>

              {publishedCase ? (
                <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5">
                  <p className="text-sm font-semibold text-emerald-300">
                    Published: {publishedCase.title}
                  </p>
                  <p className="mt-1 text-xs text-dossier-muted">
                    Investigators can now open this dossier from the Case Library.
                  </p>
                  <Link to="/cases" className="btn-primary mt-4 text-xs">
                    View in Case Library
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="btn-secondary text-xs"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={handlePublish}
                    disabled={saving || !readyToPublish}
                    className="btn-primary text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Rocket className="h-4 w-4" />
                    )}
                    Publish Case
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </section>

        {/* Right: Live Investigator Preview */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.18em] text-dossier-muted">
            <Eye className="h-4 w-4 text-amber-glow" />
            Live Investigator Preview
          </div>

          <CaseCard dossier={previewDossier} onStart={() => {}} />

          <div className="dossier-card p-5">
            <h3 className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-dossier-muted">
              Evidence Preview ({evidenceItems.length})
            </h3>
            <div className="space-y-2.5">
              {evidenceItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2 rounded-lg border border-dossier-border bg-obsidian px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-amber-glow">
                      <EvidenceTypeIcon type={item.evidence_type} className="h-3.5 w-3.5" />
                      {getEvidenceCode({ display_order: idx + 1 }, idx)}
                    </span>
                    <span className="truncate text-dossier-text">
                      {item.title.trim() || 'Untitled evidence'}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase text-dossier-dim">
                    {item.evidence_type}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* Generate Draft with AI Modal */}
      {aiModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => !generatingAi && setAiModalOpen(false)}
        >
          <form
            onSubmit={handleGenerateAiDraft}
            onClick={(e) => e.stopPropagation()}
            className="dossier-card w-full max-w-md space-y-4 bg-obsidian-surface p-6"
          >
            <div className="flex items-center justify-between border-b border-dossier-border pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-glow" />
                <h2 className="text-base font-semibold text-dossier-text">
                  Generate Draft with AI
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !generatingAi && setAiModalOpen(false)}
                className="rounded p-1 text-dossier-muted hover:text-dossier-text"
                aria-label="Close AI generator"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-dossier-muted">
              Generates a complete mystery dossier saved as <code className="font-mono">draft</code>{' '}
              for human review before publishing.
            </p>

            <div>
              <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                Mystery Topic
              </label>
              <input
                type="text"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder="e.g., Misconfigured CDN cache leaking preview drafts"
                className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                  Category
                </label>
                <select
                  value={aiCategory}
                  onChange={(e) => setAiCategory(e.target.value)}
                  className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                  Difficulty
                </label>
                <select
                  value={aiDifficulty}
                  onChange={(e) => setAiDifficulty(e.target.value)}
                  className="w-full rounded-lg border border-dossier-border bg-obsidian px-3 py-2 text-xs text-dossier-text focus:border-amber-dossier focus:outline-none"
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={generatingAi}
                onClick={() => setAiModalOpen(false)}
                className="btn-secondary text-xs"
              >
                Cancel
              </button>
              <button type="submit" disabled={generatingAi} className="btn-primary text-xs">
                {generatingAi ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate Draft
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
      <Suspense fallback={null}>
        <CaseGeneratorModal
          isOpen={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          onDraftGenerated={(data) => {
            if (!data?.draft) return;
            setDraftCaseId(data.caseId || null);
            setTitle(data.draft.title || '');
            setCategory(data.draft.category || 'Digital Literacy');
            setDifficulty(data.draft.difficulty || 'Intermediate');
            setBriefing(data.draft.briefing || '');
            setObjective(data.draft.objective || '');
            if (Array.isArray(data.draft.evidence)) {
              setEvidenceItems(data.draft.evidence);
            }
            if (data.draft.expected_conclusion) {
              setExpectedConclusion(data.draft.expected_conclusion);
            }
            if (Array.isArray(data.draft.progressive_hints)) {
              const map = { 1: '', 2: '', 3: '' };
              data.draft.progressive_hints.forEach((h) => {
                if (map[h.level] !== undefined) map[h.level] = h.hint;
              });
              setHints(map);
            }
            setStatusMessage('Report synthesized and saved as status="draft". Review before publishing.');
          }}
        />
      </Suspense>
    </div>
  );
}
