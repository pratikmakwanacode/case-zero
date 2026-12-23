import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Cpu,
  Database,
  Layers,
  Lock,
  Scale,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const FLOW_STAGES = [
  {
    step: '01',
    icon: Layers,
    title: 'React + R3F Client',
    detail: '2D Dossier UI + lazy-loaded Three.js Investigation Room with WebGL fallback.',
  },
  {
    step: '02',
    icon: Server,
    title: 'Express REST API',
    detail: 'JWT verification, ownership checks, rate limiting, and strict CORS isolation.',
  },
  {
    step: '03',
    icon: Sparkles,
    title: 'OpenRouter Mentor',
    detail: 'Task-aware Socratic model routing with curated offline fallback hints.',
  },
  {
    step: '04',
    icon: Scale,
    title: 'Deterministic Rubric',
    detail: 'Repeatable signal & evidence scoring hidden from client bundles.',
  },
  {
    step: '05',
    icon: Database,
    title: 'Supabase PostgreSQL',
    detail: 'Row-Level Security across 13+ tables; private rubrics blocked from clients.',
  },
];

const PRINCIPLES = [
  {
    principle: 'Think, Don’t Just Ask',
    detail: 'The AI Mentor asks one Socratic question at a time and refuses to spoil verdicts.',
  },
  {
    principle: 'Server-Only Secrets & Solutions',
    detail: 'OpenRouter keys, service-role keys, rubrics, and clue links never reach the browser.',
  },
  {
    principle: 'Deterministic Evaluation',
    detail: 'Scores depend purely on submitted reasoning and evidence signals — zero LLM grading drift.',
  },
  {
    principle: 'Honest Practice Indicators',
    detail: 'Skill scores and badges measure in-platform practice, never clinical or IQ claims.',
  },
];

const RUBRIC_WEIGHTS = [
  { label: 'Conclusion Quality', weight: 30, desc: 'Accuracy of core verdict or acceptable alternative.' },
  { label: 'Evidence Usage', weight: 30, desc: 'Citation of key artifacts and signal coverage.' },
  { label: 'Logical Reasoning', weight: 25, desc: 'Elimination of red herrings and causal linkage.' },
  { label: 'Explanation Quality', weight: 15, desc: 'Clarity and coherence of supporting justification.' },
];

const TECHNICAL_PITCH =
  'CASE ZERO ("Think, Don\'t Just Ask") is a 3D mystery-based learning platform built with React, Vite, Tailwind CSS, Three.js / React Three Fiber, Node.js/Express, OpenRouter, and Supabase PostgreSQL. Unlike AI tools that act as answer vending machines, CASE ZERO immerses learners in category-themed 3D investigation rooms where they inspect raw evidence, connect clues on a 3D Evidence Board, and consult a voice-enabled Holographic AI Mentor constrained by progressive Socratic hints (Levels 0–3), prompt-injection defense, and offline fallback guides. Submissions are evaluated deterministically against server-isolated rubrics (30% Conclusion, 30% Evidence, 25% Reasoning, 15% Explanation) to update 7 rolling skill practice indicators, badges, and educator cohort analytics.';

export default function AboutArchitecture() {
  const [copiedPitch, setCopiedPitch] = useState(false);

  async function handleCopyPitch() {
    try {
      await navigator.clipboard.writeText(TECHNICAL_PITCH);
      setCopiedPitch(true);
      setTimeout(() => setCopiedPitch(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-dossier-border pb-6 sm:flex-row sm:items-end">
        <div>
          <span className="case-badge mb-3">
            <Cpu className="h-3.5 w-3.5" />
            Technical Architecture
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-dossier-text">
            How CASE ZERO Works
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-dossier-muted">
            An inside look at the security boundaries, Socratic AI guardrails, and deterministic
            scoring engine behind the platform.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyPitch}
            className="btn-secondary shrink-0 text-xs"
            aria-label="Copy 150-word technical pitch"
          >
            {copiedPitch ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Copied Pitch
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                Copy Technical Pitch
              </>
            )}
          </button>
          <Link to="/demo" className="btn-primary shrink-0 text-xs">
            Try Live 3D Demo
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* System Architecture Flow */}
      <section className="mt-10">
        <h2 className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
          End-to-End Request Flow
        </h2>
        <div className="grid gap-3 md:grid-cols-5">
          {FLOW_STAGES.map((stage) => (
            <div key={stage.step} className="dossier-card flex flex-col justify-between p-4">
              <div>
                <div className="flex items-center justify-between">
                  <stage.icon className="h-4 w-4 text-amber-glow" />
                  <span className="font-mono text-[10px] text-dossier-dim">STAGE {stage.step}</span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-dossier-text">{stage.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-dossier-muted">{stage.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why CASE ZERO + Scoring Breakdown */}
      <section className="mt-10 grid gap-6 lg:grid-cols-12">
        <div className="dossier-card p-6 lg:col-span-6">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-amber-glow" />
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
              Why CASE ZERO? (Design Principles)
            </h2>
          </div>

          <div className="space-y-4">
            {PRINCIPLES.map((item) => (
              <div
                key={item.principle}
                className="rounded-lg border border-dossier-border bg-obsidian/80 p-4"
              >
                <h3 className="text-sm font-semibold text-dossier-text">{item.principle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-dossier-muted">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="dossier-card p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-amber-glow" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
                4-Dimension Rubric Weighting
              </h2>
            </div>
            <span className="font-mono text-[10px] text-amber-glow">100% TOTAL</span>
          </div>

          <div className="space-y-4">
            {RUBRIC_WEIGHTS.map((item) => (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-dossier-text">{item.label}</span>
                  <span className="font-mono font-semibold text-amber-glow">{item.weight}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-obsidian">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-dossier to-amber-glow"
                    style={{ width: `${item.weight * 2.5}%` }}
                  />
                </div>
                <p className="mt-1 text-xs text-dossier-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
