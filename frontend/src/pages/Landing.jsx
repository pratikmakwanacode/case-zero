import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  FileSearch,
  GitBranch,
  Info,
  Scale,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';

const HeroDiorama3D = lazy(() => import('../components/three/HeroDiorama3D.jsx'));

function HeroDioramaFallback() {
  return (
    <div className="dossier-card flex h-[320px] w-full flex-col justify-between bg-obsidian-surface/80 p-6">
      <div className="flex items-center justify-between font-mono text-[11px] text-amber-glow">
        <span>CASE-001 // PREVIEW</span>
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
      </div>
      <div className="space-y-3">
        <div className="h-2.5 w-2/3 rounded bg-amber-dossier/30" />
        <div className="h-2 w-full rounded bg-dossier-border" />
        <div className="h-2 w-5/6 rounded bg-dossier-border" />
      </div>
      <div className="rounded-lg border border-amber-dossier/30 bg-amber-dossier/10 px-3.5 py-2 font-mono text-[11px] text-amber-glow">
        3D Investigation Room Ready • Think, Don&apos;t Just Ask
      </div>
    </div>
  );
}

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: FileSearch,
    title: 'Inspect Evidence',
    description:
      'Review structured logs, reports, emails, and records inside each fictional case dossier.',
  },
  {
    step: '02',
    icon: GitBranch,
    title: 'Connect Clues',
    description:
      'Link corroborating artifacts on your board, track notes, and rule out weak hypotheses.',
  },
  {
    step: '03',
    icon: Scale,
    title: 'Defend Your Verdict',
    description:
      'Ask for Socratic hints when stuck, submit your conclusion, and review rubric-guided feedback.',
  },
];

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const [showDesktop3D, setShowDesktop3D] = useState(false);

  useEffect(() => {
    const check = () => {
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      setShowDesktop3D(window.innerWidth >= 1024 && !reduced);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  return (
    <div className="relative overflow-hidden bg-obsidian bg-grid-subtle">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/30 via-obsidian/80 to-obsidian" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <motion.section
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-7"
          >
          <span className="case-badge mb-5">
            <Sparkles className="h-3.5 w-3.5" />
            {t('landing.badge')}
          </span>

          <h1 className="text-4xl font-bold tracking-tight text-dossier-text sm:text-5xl lg:text-6xl">
            {t('landing.heroTitle')}{' '}
            <span className="text-amber-glow">{t('landing.heroAccent')}</span>
          </h1>

          <p className="mt-6 max-w-2xl text-base leading-relaxed text-dossier-muted sm:text-lg">
            CASE ZERO turns critical thinking, scientific reasoning, and digital literacy into
            interactive investigations. Read the evidence, build your case, and sharpen how you
            justify conclusions.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={isAuthenticated ? '/cases' : '/login'} className="btn-primary px-5 py-3">
              {t('landing.startBtn')}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/demo" className="btn-secondary border-amber-dossier/40 px-5 py-3 text-amber-glow hover:bg-amber-dossier/10">
              {t('landing.demoBtn')}
            </Link>
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              className="btn-secondary px-5 py-3"
            >
              {isAuthenticated ? 'Open Dashboard' : 'Sign In'}
            </Link>
          </div>
          </motion.section>

          <div className="lg:col-span-5">
            {showDesktop3D ? (
              <Suspense fallback={<HeroDioramaFallback />}>
                <HeroDiorama3D />
              </Suspense>
            ) : (
              <HeroDioramaFallback />
            )}
          </div>
        </div>

        {/* 3-Step Workflow */}
        <section className="mt-20">
          <div className="mb-6 flex items-center justify-between border-b border-dossier-border pb-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-dossier-muted">
              Investigation Protocol
            </h2>
            <span className="font-mono text-xs text-dossier-dim">3 STEPS</span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map(({ step, icon: Icon, title, description }, index) => (
              <motion.div
                key={step}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 + index * 0.08 }}
                className="dossier-card p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-dossier/30 bg-amber-dossier/10 text-amber-glow">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold tracking-widest text-dossier-dim">
                    STEP {step}
                  </span>
                </div>
                <h3 className="mt-5 text-base font-semibold text-dossier-text">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-dossier-muted">{description}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Honest learning disclaimer */}
        <section className="mt-14 rounded-xl border border-dossier-border bg-obsidian-surface/60 p-5">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-glow" />
            <p className="text-sm leading-relaxed text-dossier-muted">
              <span className="font-semibold text-dossier-text">Transparency note:</span> All
              dossiers in CASE ZERO are fictional learning scenarios created for skill practice.
              Investigator ranks and skill scores are practice indicators based on your submitted
              reasoning — not formal certifications or clinical assessments.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
