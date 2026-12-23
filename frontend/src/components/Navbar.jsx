import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Cpu,
  Flame,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  PenTool,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { readDailyStreak } from '../pages/DailyCase.jsx';
import RedTeamBadge from './RedTeamBadge.jsx';
import { SUPPORTED_LANGUAGES } from '../i18n/translations.js';

const NAV_ITEMS = [
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { to: '/cases', labelKey: 'nav.cases', icon: FolderOpen },
  { to: '/analytics', labelKey: 'nav.analytics', icon: BarChart3 },
  { to: '/educator', labelKey: 'nav.educator', icon: GraduationCap },
];

export default function Navbar() {
  const { isAuthenticated, profile, user, signOut } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const rank = profile?.investigator_rank ?? 'Junior Analyst';
  const displayName = profile?.display_name ?? user?.email?.split('@')[0] ?? 'Investigator';
  const isAdmin = profile?.role === 'admin';
  const navItems = isAdmin
    ? [...NAV_ITEMS, { to: '/admin/studio', labelKey: 'nav.studio', icon: PenTool }]
    : NAV_ITEMS;

  async function handleSignOut() {
    setMobileOpen(false);
    await signOut();
    navigate('/');
  }

  const linkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-amber-dossier/15 text-amber-glow border border-amber-dossier/30'
        : 'text-dossier-muted hover:text-dossier-text hover:bg-obsidian-elevated border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-dossier-border bg-obsidian/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Branding */}
        <Link to="/" className="flex items-center gap-3 focus:outline-none">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 text-amber-glow">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-mono text-sm font-semibold tracking-[0.2em] text-dossier-text">
              CASE ZERO
            </span>
            <span className="mt-1 hidden font-mono text-[10px] tracking-[0.18em] text-dossier-dim sm:block">
              INVESTIGATION BUREAU
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1.5 md:flex" aria-label="Primary">
          {isAuthenticated &&
            navItems.map(({ to, labelKey, icon: Icon }) => (
              <NavLink key={to} to={to} className={linkClass}>
                <Icon className="h-4 w-4" />
                {t(labelKey)}
              </NavLink>
            ))}
        </nav>

        {/* Right actions */}
        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            to="/daily"
            title="3-Minute Daily Micro-Case"
            className="inline-flex items-center gap-1 rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 px-2.5 py-1.5 font-mono text-[11px] font-semibold text-amber-glow hover:bg-amber-dossier/20"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>{readDailyStreak().current_streak}d</span>
          </Link>
          <RedTeamBadge />
          <select
            aria-label="Select interface language"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className="rounded-lg border border-dossier-border bg-obsidian-surface px-2 py-1.5 font-mono text-[11px] font-medium text-dossier-muted focus:border-amber-dossier focus:outline-none"
          >
            {SUPPORTED_LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event('casezero:open-palette'))}
            aria-label="Open command palette"
            className="inline-flex items-center gap-2 rounded-lg border border-dossier-border bg-obsidian-surface px-2.5 py-1.5 font-mono text-[11px] text-dossier-dim transition-colors hover:border-dossier-borderHover hover:text-dossier-text"
          >
            <span>Search</span>
            <kbd className="rounded border border-dossier-border bg-obsidian px-1.5 py-0.5 text-[10px] text-amber-glow">
              Ctrl+K
            </kbd>
          </button>
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-2 rounded-full border border-dossier-border bg-obsidian-surface px-3 py-1">
                <span className="h-2 w-2 rounded-full bg-amber-glow" />
                <span className="max-w-[120px] truncate text-xs font-medium text-dossier-text">
                  {displayName}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-amber-glow">
                  {rank}
                </span>
              </div>
              <button type="button" onClick={handleSignOut} className="btn-secondary px-3 py-2 text-xs">
                <LogOut className="h-3.5 w-3.5" />
                {t('nav.logout')}
              </button>
            </>
          ) : (
            <>
              <Link
                to="/architecture"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-dossier-muted transition-colors hover:text-dossier-text"
              >
                <Cpu className="h-3.5 w-3.5" />
                {t('nav.architecture')}
              </Link>
              <Link to="/cases" className="text-sm font-medium text-dossier-muted transition-colors hover:text-dossier-text">
                {t('nav.cases')}
              </Link>
              <Link to="/login" className="btn-primary px-3.5 py-2 text-xs">
                <LogIn className="h-3.5 w-3.5" />
                {t('nav.signin')}
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-dossier-border text-dossier-muted transition-colors hover:border-dossier-borderHover hover:text-dossier-text md:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-dossier-border bg-obsidian-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <div className="mb-2 flex items-center justify-between rounded-lg border border-dossier-border bg-obsidian px-3 py-2">
                  <span className="truncate text-sm font-medium text-dossier-text">
                    {displayName}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-amber-glow">
                    {rank}
                  </span>
                </div>
                {navItems.map(({ to, labelKey, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={linkClass}
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon className="h-4 w-4" />
                    {t(labelKey)}
                  </NavLink>
                ))}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="btn-secondary mt-2 w-full justify-center"
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/cases"
                  className="btn-secondary w-full justify-center"
                  onClick={() => setMobileOpen(false)}
                >
                  <FolderOpen className="h-4 w-4" />
                  Browse Cases
                </Link>
                <Link
                  to="/login"
                  className="btn-primary w-full justify-center"
                  onClick={() => setMobileOpen(false)}
                >
                  <LogIn className="h-4 w-4" />
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
