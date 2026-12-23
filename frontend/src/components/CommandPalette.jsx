import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Box,
  Compass,
  Cpu,
  FolderOpen,
  GraduationCap,
  LayoutDashboard,
  NotebookPen,
  PenTool,
  Search,
  Sparkles,
} from 'lucide-react';
import { fetchCases } from '../services/api.js';

const STATIC_PAGES = [
  { id: 'nav-dashboard', label: 'Dashboard', group: 'Pages', to: '/dashboard', icon: LayoutDashboard },
  { id: 'nav-cases', label: 'Case Library', group: 'Pages', to: '/cases', icon: FolderOpen },
  { id: 'nav-demo', label: 'Try Live 3D Demo', group: 'Pages', to: '/demo', icon: Compass },
  { id: 'nav-analytics', label: 'Skill Analytics', group: 'Pages', to: '/analytics', icon: BarChart3 },
  { id: 'nav-educator', label: 'Educator Cohort Dashboard', group: 'Pages', to: '/educator', icon: GraduationCap },
  { id: 'nav-studio', label: 'Case Authoring Studio', group: 'Pages', to: '/admin/studio', icon: PenTool },
  { id: 'nav-arch', label: 'System Architecture', group: 'Pages', to: '/architecture', icon: Cpu },
];

const FALLBACK_CASES = [
  { id: '10000000-0000-4000-8000-000000000001', title: 'The Missing Exhibition Artifact', category: 'Logical Mystery' },
  { id: '20000000-0000-4000-8000-000000000002', title: 'The Disappearing Water', category: 'Scientific Mystery' },
  { id: '30000000-0000-4000-8000-000000000003', title: 'The Suspicious Email', category: 'Digital Literacy' },
];

function dispatchRoomCommand(action, payload = null) {
  window.dispatchEvent(new CustomEvent('casezero:command', { detail: { action, payload } }));
}

export default function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [cases, setCases] = useState(FALLBACK_CASES);

  const inputRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const inInvestigationRoom =
    location.pathname.startsWith('/investigate/') || location.pathname === '/demo';

  useEffect(() => {
    function handleGlobalKeyDown(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === 'Escape' && open) {
        event.preventDefault();
        setOpen(false);
      }
    }

    const handleOpenEvent = () => setOpen(true);

    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('casezero:open-palette', handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('casezero:open-palette', handleOpenEvent);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
    setTimeout(() => inputRef.current?.focus(), 20);

    fetchCases()
      .then((res) => {
        if (Array.isArray(res?.cases) && res.cases.length > 0) {
          setCases(res.cases);
        }
      })
      .catch(() => {
        // Keep fallback list when offline
      });
  }, [open]);

  const items = useMemo(() => {
    const roomActions = inInvestigationRoom
      ? [
          { id: 'room-view', label: 'Toggle 2D / 3D View', group: 'Room Actions', icon: Box, run: () => dispatchRoomCommand('toggle-view') },
          { id: 'room-mentor', label: 'Toggle AI Mentor', group: 'Room Actions', icon: Sparkles, run: () => dispatchRoomCommand('toggle-mentor') },
          { id: 'room-notes', label: 'Toggle Investigation Notes', group: 'Room Actions', icon: NotebookPen, run: () => dispatchRoomCommand('toggle-notes') },
          { id: 'cam-overview', label: 'Camera: Overview', group: 'Room Actions', icon: Box, run: () => dispatchRoomCommand('camera', 'overview') },
          { id: 'cam-desk', label: 'Camera: Desk', group: 'Room Actions', icon: Box, run: () => dispatchRoomCommand('camera', 'desk') },
          { id: 'cam-board', label: 'Camera: Evidence Board', group: 'Room Actions', icon: Box, run: () => dispatchRoomCommand('camera', 'board') },
          { id: 'cam-display', label: 'Camera: Display Case', group: 'Room Actions', icon: Box, run: () => dispatchRoomCommand('camera', 'display') },
          { id: 'cam-showcase', label: 'Toggle Showcase Tour', group: 'Room Actions', icon: Sparkles, run: () => dispatchRoomCommand('toggle-showcase') },
          { id: 'cam-director', label: 'Toggle Director Mode (Projector Pitch)', group: 'Room Actions', icon: Sparkles, run: () => dispatchRoomCommand('toggle-director') },
        ]
      : [];

    const caseItems = cases.map((c) => ({
      id: `case-${c.id}`,
      label: c.title,
      subtitle: c.category,
      group: 'Cases',
      icon: FolderOpen,
      run: () => navigate(`/investigate/${c.id}`),
    }));

    const pageItems = STATIC_PAGES.map((p) => ({
      ...p,
      run: () => navigate(p.to),
    }));

    const all = [...roomActions, ...caseItems, ...pageItems];
    const q = query.trim().toLowerCase();
    if (!q) return all;

    return all.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)),
    );
  }, [cases, inInvestigationRoom, navigate, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setSelectedIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setSelectedIndex((prev) => (items.length > 0 ? (prev - 1 + items.length) % items.length : 0));
    } else if (event.key === 'Enter' && items[selectedIndex]) {
      event.preventDefault();
      items[selectedIndex].run();
      setOpen(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            role="dialog"
            aria-modal="true"
            aria-label="Global Command Palette"
            className="dossier-card w-full max-w-lg overflow-hidden border-dossier-borderHover bg-obsidian-surface"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-dossier-border px-4 py-3">
              <Search className="h-4 w-4 text-amber-glow" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Jump to a case, page, or 3D room action..."
                aria-label="Command palette search"
                className="w-full bg-transparent text-sm text-dossier-text placeholder:text-dossier-dim focus:outline-none focus-visible:ring-0"
              />
              <kbd className="rounded border border-dossier-border bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-dossier-dim">
                ESC
              </kbd>
            </div>

            <div className="max-h-[340px] overflow-y-auto p-2">
              {items.length === 0 ? (
                <p className="p-6 text-center text-xs text-dossier-muted">
                  No matching commands or cases.
                </p>
              ) : (
                items.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        item.run();
                        setOpen(false);
                      }}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-xs transition-colors ${
                        active
                          ? 'bg-amber-dossier/15 text-amber-glow'
                          : 'text-dossier-text hover:bg-obsidian-elevated'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" />
                        <div className="min-w-0">
                          <p className="truncate font-medium">{item.label}</p>
                          {item.subtitle && (
                            <p className="truncate font-mono text-[10px] text-dossier-dim">
                              {item.subtitle}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-dossier-dim">
                        {item.group}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
