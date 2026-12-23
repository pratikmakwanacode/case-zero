import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail, RefreshCw, ShieldAlert, Sparkles, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_EMAIL = 'demo.codex01@example.com';
const DEMO_PASS = 'CaseZero@2026';

export default function Login() {
  const { isAuthenticated, isSupabaseConfigured, signIn, signUp, resendConfirmationEmail } = useAuth();
  const [mode, setMode] = useState('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from ?? '/dashboard';

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  function validate() {
    const errors = {};
    const trimmedEmail = email.trim();

    if (mode === 'signup' && displayName.trim().length < 2) {
      errors.displayName = 'Enter a display name (at least 2 characters).';
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    if (!password || password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    setInfoMessage('');
    setSuccessMessage('');
    setNeedsEmailConfirm(false);

    if (!validate()) return;

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const { error } = await signIn({ email: email.trim(), password });
        if (error) {
          const msg = error.message ?? 'Unable to sign in. Check your credentials.';
          if (/email not confirmed/i.test(msg)) {
            setNeedsEmailConfirm(true);
            setFormError(
              'Your email address has not been confirmed yet. Check your inbox or click below to resend the confirmation link.',
            );
          } else {
            setFormError(msg);
          }
          return;
        }
        navigate(redirectTo, { replace: true });
      } else {
        const { data, error } = await signUp({
          email: email.trim(),
          password,
          displayName: displayName.trim(),
        });

        if (error) {
          setFormError(error.message ?? 'Unable to create your account.');
          return;
        }

        if (data?.session) {
          navigate(redirectTo, { replace: true });
        } else {
          setInfoMessage(
            'Account created! Please check your email inbox (and spam folder) to confirm your account before signing in.',
          );
          setMode('signin');
          setPassword('');
        }
      }
    } catch (err) {
      setFormError(err?.message ?? 'Unexpected authentication error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResendConfirmation() {
    const cleanEmail = email.trim();
    if (!cleanEmail || resending) return;

    setResending(true);
    setFormError('');
    setSuccessMessage('');
    try {
      const { error } = await resendConfirmationEmail(cleanEmail);
      if (error) {
        setFormError(error.message ?? 'Could not resend confirmation email.');
      } else {
        setNeedsEmailConfirm(false);
        setSuccessMessage(
          `Confirmation email resent to ${cleanEmail}. Check your inbox and spam folder.`,
        );
      }
    } catch (err) {
      setFormError(err?.message ?? 'Could not resend confirmation email.');
    } finally {
      setResending(false);
    }
  }

  async function handleDemoAccountLogin() {
    setFormError('');
    setInfoMessage('');
    setSuccessMessage('');
    setFieldErrors({});
    setNeedsEmailConfirm(false);
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASS);

    setSubmitting(true);
    try {
      const { error } = await signIn({ email: DEMO_EMAIL, password: DEMO_PASS });
      if (error) {
        setFormError(
          error.message ?? 'Demo account could not sign in. Run `npm run seed:demo` first.',
        );
        return;
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setFormError(err?.message ?? 'Unable to sign in with demo account.');
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setFormError('');
    setInfoMessage('');
    setSuccessMessage('');
    setNeedsEmailConfirm(false);
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-obsidian bg-grid-subtle px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="dossier-card w-full max-w-md p-6 sm:p-8"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 text-amber-glow">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-dossier-text">
              {mode === 'signin' ? 'Analyst Sign In' : 'Create Investigator Profile'}
            </h1>
            <p className="font-mono text-[11px] uppercase tracking-wider text-dossier-dim">
              CASE ZERO // CLEARANCE PORTAL
            </p>
          </div>
        </div>

        {/* Mode toggle */}
        <div className="mt-6 grid grid-cols-2 rounded-lg border border-dossier-border bg-obsidian p-1">
          <button
            type="button"
            onClick={() => switchMode('signin')}
            className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              mode === 'signin'
                ? 'bg-obsidian-elevated text-amber-glow'
                : 'text-dossier-muted hover:text-dossier-text'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              mode === 'signup'
                ? 'bg-obsidian-elevated text-amber-glow'
                : 'text-dossier-muted hover:text-dossier-text'
            }`}
          >
            Sign Up
          </button>
        </div>

        {!isSupabaseConfigured && (
          <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 p-3 text-xs text-amber-glow">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Supabase environment variables are not configured yet. Add{' '}
              <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code className="font-mono">frontend/.env</code> to enable authentication.
            </span>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mt-5 space-y-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
            {needsEmailConfirm && email.trim() && (
              <button
                type="button"
                onClick={handleResendConfirmation}
                disabled={resending}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-dossier/40 bg-amber-dossier/15 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-glow transition-colors hover:bg-amber-dossier/25 disabled:opacity-60"
              >
                {resending ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Resending...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Resend Confirmation Email
                  </>
                )}
              </button>
            )}
          </div>
        )}

        {infoMessage && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 p-3 text-xs text-amber-glow"
          >
            <Mail className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{infoMessage}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="displayName"
                className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-dossier-muted"
              >
                Display Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dossier-dim" />
                <input
                  id="displayName"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Morgan"
                  className="w-full rounded-lg border border-dossier-border bg-obsidian py-2.5 pl-10 pr-3 text-sm text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none focus:ring-1 focus:ring-amber-dossier"
                />
              </div>
              {fieldErrors.displayName && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.displayName}</p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-dossier-muted"
            >
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dossier-dim" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="analyst@example.com"
                className="w-full rounded-lg border border-dossier-border bg-obsidian py-2.5 pl-10 pr-3 text-sm text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none focus:ring-1 focus:ring-amber-dossier"
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-dossier-muted"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dossier-dim" />
              <input
                id="password"
                type="password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-dossier-border bg-obsidian py-2.5 pl-10 pr-3 text-sm text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none focus:ring-1 focus:ring-amber-dossier"
              />
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary mt-2 w-full py-2.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {mode === 'signin' ? 'Signing In...' : 'Creating Profile...'}
              </>
            ) : mode === 'signin' ? (
              'Sign In'
            ) : (
              'Create Account'
            )}
          </button>

          {mode === 'signin' && (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleDemoAccountLogin}
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 px-3 py-2 text-xs font-semibold text-amber-glow transition-colors hover:bg-amber-dossier/20 disabled:opacity-60"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Use Demo Account
              </button>
              <p className="mt-1.5 text-center font-mono text-[10px] text-dossier-dim">
                {DEMO_EMAIL} • {DEMO_PASS}
              </p>
            </div>
          )}
        </form>
      </motion.div>
    </div>
  );
}
