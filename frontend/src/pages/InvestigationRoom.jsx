import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  BookmarkPlus,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileSearch,
  GitBranch,
  LayoutGrid,
  Loader2,
  NotebookPen,
  Save,
  Scale,
  WifiOff,
  X,
} from 'lucide-react';
import EvidenceCard, { EvidenceInspectorModal } from '../components/EvidenceCard.jsx';
import ClueBoard from '../components/ClueBoard.jsx';
import MentorChat from '../components/MentorChat.jsx';
import OnboardingTour, { isTourDone } from '../components/OnboardingTour.jsx';
import AssistModeSelector, { readStoredAssistMode } from '../components/AssistModeSelector.jsx';
import SessionTimer from '../components/SessionTimer.jsx';
import InspectionOverlay from '../components/three/InspectionOverlay.jsx';
import RoomA11yBridge from '../components/three/RoomA11yBridge.jsx';
import { WorkspaceSkeleton } from '../components/Skeleton.jsx';
import { useInvestigationShortcuts } from '../hooks/useInvestigationShortcuts.js';
import { useDemoMode } from '../hooks/useDemoMode.js';
import { useCoopBoard } from '../hooks/useCoopBoard.js';
import LogViewerModal from '../components/LogViewerModal.jsx';
import AiTelemetryBadge from '../components/AiTelemetryBadge.jsx';
const InterrogationModal = lazy(() => import('../components/InterrogationModal.jsx'));
import {
  clearPendingNote,
  readCaseCache,
  readPendingNote,
  useOnlineStatus,
  writeCaseCache,
  writePendingNote,
} from '../hooks/useOnlineStatus.js';
import { soundEngine } from '../utils/soundEngine.js';
import { exportAsJSON, exportAsMarkdown } from '../utils/exportNotebook.js';
import { trackEvent } from '../utils/telemetry.js';

const InvestigationScene = lazy(() => import('../components/three/InvestigationScene.jsx'));

class SceneLoadErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}
import {
  createClueConnection,
  deleteClueConnection,
  fetchAnnotations,
  fetchCase,
  fetchCaseEvidence,
  fetchDemoCase,
  fetchInvestigation,
  saveInvestigationNotes,
  startInvestigation,
  upsertAnnotation,
} from '../services/api.js';

const TABS = [
  { id: 'evidence', label: 'Evidence Room', icon: FileSearch },
  { id: 'board', label: 'Clue Board', icon: GitBranch },
  { id: 'notes', label: 'Notes', icon: NotebookPen },
];

function formatSavedTime(isoString) {
  if (!isoString) return null;
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function readLocalSet(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeLocalSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch {
    // Ignore storage quota errors
  }
}

export default function InvestigationRoom({ demoMode = false }) {
  const { caseId } = useParams();
  const {
    demoState,
    saveDemoNotes,
    addDemoConnection,
    removeDemoConnection,
    sendDemoMentorMessage,
  } = useDemoMode();

  const [caseData, setCaseData] = useState(null);
  const [evidence, setEvidence] = useState([]);
  const [investigation, setInvestigation] = useState(null);
  const [connections, setConnections] = useState([]);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [interrogationOpen, setInterrogationOpen] = useState(false);
  const [aiTelemetry, setAiTelemetry] = useState(null);
  const [assistMode, setAssistMode] = useState('standard');

  useEffect(() => {
    if (investigation?.id) {
      setAssistMode(readStoredAssistMode(investigation.id));
    }
  }, [investigation?.id]);
  const [mentorInteractions, setMentorInteractions] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [saveState, setSaveState] = useState('idle'); // idle | dirty | saving | saved | error

  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState('evidence');
  const [viewMode, setViewMode] = useState(demoMode ? '3d' : '2d'); // '2d' | '3d'
  const [cameraPreset, setCameraPreset] = useState('overview');
  const [cameraPresetKey, setCameraPresetKey] = useState(0);
  const [clueModalOpen, setClueModalOpen] = useState(false);
  const [demoEvalOpen, setDemoEvalOpen] = useState(false);
  const [hologramMentorOpen, setHologramMentorOpen] = useState(false);
  const [mentorThinking, setMentorThinking] = useState(false);
  const [contextLostNotice, setContextLostNotice] = useState(false);
  const [usingCachedDossier, setUsingCachedDossier] = useState(false);
  const [tourOpen, setTourOpen] = useState(() => !isTourDone());
  const [logViewerItem, setLogViewerItem] = useState(null);
  const [coopRoomId, setCoopRoomId] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('coop') || '';
    } catch {
      return '';
    }
  });
  const [coopCopied, setCoopCopied] = useState(false);
  const { connected: coopConnected, peerCount: coopPeers, broadcastEvent } = useCoopBoard(coopRoomId);
  const [a11yAnnouncement, setA11yAnnouncement] = useState('');
  const [briefingOpen, setBriefingOpen] = useState(true);
  const [inspectedItem, setInspectedItem] = useState(null);
  const [viewedIds, setViewedIds] = useState(() => new Set());
  const [relevantIds, setRelevantIds] = useState(() => new Set());
  const [annotationsByEvidence, setAnnotationsByEvidence] = useState({});
  const [hypothesisSnapshots, setHypothesisSnapshots] = useState([]);
  const [snapshotSavedMsg, setSnapshotSavedMsg] = useState(false);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  const [isConnecting, setIsConnecting] = useState(false);
  const [deletingConnectionId, setDeletingConnectionId] = useState(null);

  const hydratedNotesRef = useRef(false);
  const saveTimerRef = useRef(null);
  const lastSavedNoteRef = useRef('');

  // Load case briefing, evidence, and active investigation state (or Demo Sandbox)
  useEffect(() => {
    if (!demoMode && !caseId) {
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10_000);

    async function loadWorkspace() {
      setLoading(true);
      setLoadError('');
      hydratedNotesRef.current = false;

      try {
        if (demoMode) {
          const demoRes = await fetchDemoCase(controller.signal);
          if (controller.signal.aborted) return;
          const demoInv = { id: 'demo-sandbox', case_id: demoRes?.case?.id, status: 'active' };
          setCaseData(demoRes?.case ?? null);
          setEvidence(demoRes?.evidence ?? []);
          setInvestigation(demoInv);
          setConnections(demoState.clue_connections ?? []);
          setMentorInteractions(demoState.mentor_interactions ?? []);
          setNoteText(demoState.note_text ?? '');
          lastSavedNoteRef.current = demoState.note_text ?? '';
          setViewedIds(readLocalSet('cz_viewed_demo-sandbox'));
          setRelevantIds(readLocalSet('cz_relevant_demo-sandbox'));
          hydratedNotesRef.current = true;
          return;
        }

        const [invStartRes, caseRes, evidenceRes] = await Promise.all([
          startInvestigation(caseId),
          fetchCase(caseId, controller.signal),
          fetchCaseEvidence(caseId, controller.signal),
        ]);

        const invRecord = invStartRes?.investigation;
        if (!invRecord?.id) {
          throw new Error('Could not initialize investigation record.');
        }

        const [stateRes, annotationsRes] = await Promise.all([
          fetchInvestigation(invRecord.id, controller.signal),
          fetchAnnotations(invRecord.id, controller.signal).catch(() => ({ annotations: [] })),
        ]);

        if (controller.signal.aborted) return;

        const annMap = {};
        const keyClueSet = readLocalSet(`cz_relevant_${invRecord.id}`);
        for (const ann of annotationsRes?.annotations ?? []) {
          annMap[ann.evidence_id] = ann;
          if (ann.is_key_clue) keyClueSet.add(ann.evidence_id);
        }

        setCaseData(caseRes?.case ?? null);
        setEvidence(evidenceRes?.evidence ?? []);
        setInvestigation(stateRes?.investigation ?? invRecord);
        setConnections(stateRes?.clue_connections ?? []);
        setMentorInteractions(stateRes?.mentor_interactions ?? []);
        setAnnotationsByEvidence(annMap);
        setUsingCachedDossier(false);

        const pending = readPendingNote(invRecord.id);
        const initialNote = pending?.noteText ?? stateRes?.note_text ?? '';
        setNoteText(initialNote);
        lastSavedNoteRef.current = stateRes?.note_text ?? '';
        setLastSavedAt(stateRes?.note_updated_at ?? null);
        setSaveState(pending ? 'dirty' : stateRes?.note_updated_at ? 'saved' : 'idle');

        writeCaseCache(caseId, {
          caseData: caseRes?.case ?? null,
          evidence: evidenceRes?.evidence ?? [],
          investigation: stateRes?.investigation ?? invRecord,
          clue_connections: stateRes?.clue_connections ?? [],
          mentor_interactions: stateRes?.mentor_interactions ?? [],
          note_text: initialNote,
        });

        setViewedIds(readLocalSet(`cz_viewed_${invRecord.id}`));
        setRelevantIds(keyClueSet);
        writeLocalSet(`cz_relevant_${invRecord.id}`, keyClueSet);
        try {
          const savedSnaps = JSON.parse(
            localStorage.getItem(`casezero_hypotheses_${invRecord.id}`) || '[]',
          );
          if (Array.isArray(savedSnaps)) setHypothesisSnapshots(savedSnaps);
        } catch {
          // Ignore storage errors
        }
        hydratedNotesRef.current = true;
      } catch (err) {
        if (timedOut || err.name !== 'AbortError') {
          const cached = readCaseCache(caseId);
          if (cached?.caseData) {
            setCaseData(cached.caseData);
            setEvidence(cached.evidence ?? []);
            setInvestigation(cached.investigation ?? null);
            setConnections(cached.clue_connections ?? []);
            setMentorInteractions(cached.mentor_interactions ?? []);
            const cachedNote = cached.note_text ?? '';
            setNoteText(cachedNote);
            lastSavedNoteRef.current = cachedNote;
            setUsingCachedDossier(true);
            hydratedNotesRef.current = true;
          } else {
            setLoadError(
              timedOut
                ? 'Request timed out while loading the investigation room. Ensure the backend server is running and try again.'
                : err.message ??
                    'Unable to load this investigation. Ensure the backend API and Supabase are configured.',
            );
          }
        }
      } finally {
        clearTimeout(timeoutId);
        if (!controller.signal.aborted || timedOut) setLoading(false);
      }
    }

    loadWorkspace();

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [caseId, retryKey]);

  const persistNotes = useCallback(
    async (textToSave) => {
      if (!investigation?.id) return;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      if (demoMode) {
        saveDemoNotes(textToSave);
        lastSavedNoteRef.current = textToSave;
        setLastSavedAt(new Date().toISOString());
        setSaveState('saved');
        return;
      }

      if (!isOnline) {
        writePendingNote(investigation.id, textToSave);
        setSaveState('dirty');
        return;
      }

      setSaveState('saving');
      try {
        const res = await saveInvestigationNotes(investigation.id, textToSave);
        lastSavedNoteRef.current = textToSave;
        clearPendingNote(investigation.id);
        setLastSavedAt(res?.note?.updated_at ?? new Date().toISOString());
        setSaveState('saved');
      } catch {
        writePendingNote(investigation.id, textToSave);
        setSaveState('error');
      }
    },
    [investigation?.id, isOnline],
  );

  // Auto-sync queued offline notes when connectivity returns
  useEffect(() => {
    if (!isOnline || !investigation?.id) return;
    const pending = readPendingNote(investigation.id);
    if (pending && typeof pending.noteText === 'string') {
      persistNotes(pending.noteText);
    }
  }, [isOnline, investigation?.id, persistNotes]);

  useEffect(() => {
    function handleCommand(event) {
      const { action, payload } = event?.detail ?? {};
      if (action === 'toggle-view') {
        setViewMode((prev) => (prev === '3d' ? '2d' : '3d'));
      } else if (action === 'toggle-mentor') {
        if (viewMode !== '3d') setViewMode('3d');
        setHologramMentorOpen((prev) => !prev);
      } else if (action === 'toggle-notes') {
        setActiveTab((prev) => (prev === 'notes' ? 'evidence' : 'notes'));
      } else if (action === 'camera' && payload) {
        if (viewMode !== '3d') setViewMode('3d');
        setCameraPreset(payload);
        setCameraPresetKey((k) => k + 1);
      }
    }

    window.addEventListener('casezero:command', handleCommand);
    return () => window.removeEventListener('casezero:command', handleCommand);
  }, [viewMode]);

  useInvestigationShortcuts({
    enabled: !loading && !loadError,
    onPreset: (presetName) => {
      if (viewMode !== '3d') setViewMode('3d');
      setCameraPreset(presetName);
      setCameraPresetKey((k) => k + 1);
      setA11yAnnouncement(`Camera focused on ${presetName}`);
    },
    onToggleMentor: () => {
      const nextMuted = soundEngine.toggleMute();
      window.dispatchEvent(new CustomEvent('casezero:command', { detail: { action: 'sync-mute' } }));
      setA11yAnnouncement(nextMuted ? 'Audio muted' : 'Audio unmuted');
    },
    onToggleNotes: () => {
      setActiveTab((prev) => (prev === 'notes' ? 'evidence' : 'notes'));
    },
    onToggleUv: () => {
      window.dispatchEvent(new CustomEvent('casezero:command', { detail: { action: 'toggle-uv' } }));
      setA11yAnnouncement('Toggled forensic UV highlight');
    },
    onToggleDirector: () => {
      if (viewMode !== '3d') setViewMode('3d');
      window.dispatchEvent(new CustomEvent('casezero:command', { detail: { action: 'toggle-director' } }));
      setA11yAnnouncement('Toggled Director Mode');
    },
    onToggleViewMode: () => {
      setViewMode((prev) => {
        const next = prev === '3d' ? '2d' : '3d';
        setA11yAnnouncement(`Switched to ${next.toUpperCase()} mode`);
        return next;
      });
    },
    onEscape: () => {
      window.dispatchEvent(new CustomEvent('casezero:command', { detail: { action: 'exit-director' } }));
      if (inspectedItem) {
        setInspectedItem(null);
        setCameraPreset('overview');
        setCameraPresetKey((k) => k + 1);
        setA11yAnnouncement('Closed inspector and returned to overview');
      } else if (clueModalOpen) {
        setClueModalOpen(false);
        setA11yAnnouncement('Closed clue connections modal');
      } else if (hologramMentorOpen) {
        setHologramMentorOpen(false);
        setA11yAnnouncement('Closed AI Mentor panel');
      }
    },
  });

  // Debounced auto-save for investigation notes (1s after typing stops)
  useEffect(() => {
    if (!hydratedNotesRef.current || !investigation?.id) return undefined;
    if (noteText === lastSavedNoteRef.current) return undefined;

    setSaveState('dirty');
    saveTimerRef.current = setTimeout(() => {
      persistNotes(noteText);
    }, 1000);

    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, [noteText, investigation?.id, persistNotes]);

  function handleInspectEvidence(item) {
    soundEngine.play('inspect');
    setInspectedItem(item);
    setA11yAnnouncement(`Inspecting ${item?.title || 'evidence item'}`);
    if (!investigation?.id) return;

    trackEvent(investigation.id, 'evidence_viewed', { evidence_id: item.id });

    setViewedIds((prev) => {
      if (prev.has(item.id)) return prev;
      const next = new Set(prev);
      next.add(item.id);
      writeLocalSet(`cz_viewed_${investigation.id}`, next);
      return next;
    });
  }

  function handleToggleRelevant(evidenceId) {
    if (!investigation?.id) return;

    const currentlyRelevant = relevantIds.has(evidenceId);
    const nextRelevant = !currentlyRelevant;

    setRelevantIds((prev) => {
      const next = new Set(prev);
      if (nextRelevant) {
        next.add(evidenceId);
        trackEvent(investigation.id, 'evidence_marked_relevant', { evidence_id: evidenceId });
      } else {
        next.delete(evidenceId);
      }
      writeLocalSet(`cz_relevant_${investigation.id}`, next);
      return next;
    });

    const existingText = annotationsByEvidence[evidenceId]?.annotation_text ?? '';
    setAnnotationsByEvidence((prev) => ({
      ...prev,
      [evidenceId]: { ...prev[evidenceId], evidence_id: evidenceId, annotation_text: existingText, is_key_clue: nextRelevant },
    }));

    if (!demoMode && isOnline) {
      upsertAnnotation(investigation.id, evidenceId, {
        annotationText: existingText,
        isKeyClue: nextRelevant,
      }).catch(() => {});
    }
  }

  async function handleSaveAnnotation(evidenceId, { annotationText, isKeyClue }) {
    if (!investigation?.id) return;

    setAnnotationsByEvidence((prev) => ({
      ...prev,
      [evidenceId]: {
        ...prev[evidenceId],
        evidence_id: evidenceId,
        annotation_text: annotationText,
        is_key_clue: isKeyClue,
      },
    }));

    setRelevantIds((prev) => {
      const next = new Set(prev);
      if (isKeyClue) next.add(evidenceId);
      else next.delete(evidenceId);
      writeLocalSet(`cz_relevant_${investigation.id}`, next);
      return next;
    });

    if (!demoMode && isOnline) {
      await upsertAnnotation(investigation.id, evidenceId, { annotationText, isKeyClue });
    }
  }

  function handleSaveHypothesisSnapshot() {
    const clean = noteText.trim();
    if (!investigation?.id || clean.length < 5) return;

    const snapshot = {
      timestamp: new Date().toISOString(),
      text: clean,
      evidenceCount: viewedIds.size,
    };

    setHypothesisSnapshots((prev) => {
      const next = [...prev, snapshot];
      try {
        localStorage.setItem(`casezero_hypotheses_${investigation.id}`, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });

    trackEvent(investigation.id, 'hypothesis_snapshot', {
      text: clean.slice(0, 400),
      evidence_count: viewedIds.size,
    });
    setSnapshotSavedMsg(true);
    setTimeout(() => setSnapshotSavedMsg(false), 1800);
  }

  async function handleConnectClues({ evidenceAId, evidenceBId, userLabel }) {
    if (!investigation?.id) return;
    if (demoMode) {
      const created = addDemoConnection({ evidenceAId, evidenceBId, userLabel });
      soundEngine.play('connect');
      setConnections((prev) => [...prev, created]);
      setA11yAnnouncement(`Linked clues as ${userLabel || 'connected'}`);
      return;
    }
    setIsConnecting(true);
    try {
      const res = await createClueConnection(investigation.id, {
        evidenceAId,
        evidenceBId,
        userLabel,
      });
      if (res?.connection) {
        soundEngine.play('connect');
        trackEvent(investigation.id, 'clue_connected', {
          evidence_a_id: evidenceAId,
          evidence_b_id: evidenceBId,
        });
        const connWithSignal = {
          ...res.connection,
          signal: res.signal ?? res.connection.signal ?? 'recorded',
        };
        setConnections((prev) => [...prev, connWithSignal]);
      }
    } finally {
      setIsConnecting(false);
    }
  }

  async function handleDeleteConnection(connectionId) {
    if (!investigation?.id) return;
    if (demoMode) {
      removeDemoConnection(connectionId);
      setConnections((prev) => prev.filter((item) => item.id !== connectionId));
      return;
    }
    setDeletingConnectionId(connectionId);
    try {
      await deleteClueConnection(investigation.id, connectionId);
      setConnections((prev) => prev.filter((item) => item.id !== connectionId));
    } finally {
      setDeletingConnectionId(null);
    }
  }

  if (loading) {
    return <WorkspaceSkeleton />;
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="dossier-card p-8">
          <div className="flex items-center gap-2 text-rose-400">
            <AlertCircle className="h-5 w-5" />
            <h1 className="text-lg font-semibold">Unable to Open Investigation</h1>
                </div>
          <p className="mt-3 text-sm leading-relaxed text-dossier-muted">{loadError}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="btn-primary text-xs"
            >
              Retry
            </button>
            <Link to="/cases" className="btn-secondary text-xs">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Case Library
            </Link>
            <Link to="/dashboard" className="btn-secondary text-xs">
              Return to Dashboard
            </Link>
                </div>
              </div>
            </div>
    );
  }

  const inspectedIndex = inspectedItem
    ? evidence.findIndex((item) => item.id === inspectedItem.id)
    : 0;
  const formattedSavedTime = formatSavedTime(lastSavedAt);

  return (
    <div className="mx-auto max-w-7xl overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8">
      <RoomA11yBridge announcement={a11yAnnouncement} />
      {/* Top Action Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/cases"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-dossier-muted transition-colors hover:text-dossier-text"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Case Library
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <SessionTimer investigationId={investigation?.id} />
          <button
            type="button"
            onClick={() => {
              const id = coopRoomId || Math.random().toString(36).slice(2, 8).toUpperCase();
              setCoopRoomId(id);
              try {
                const url = `${window.location.origin}${window.location.pathname}?coop=${id}`;
                navigator.clipboard?.writeText(url);
                setCoopCopied(true);
                setTimeout(() => setCoopCopied(false), 2000);
              } catch {
                // Ignore clipboard errors
              }
            }}
            className="btn-secondary px-2.5 py-1.5 font-mono text-[11px]"
            title="Share Co-Op Evidence Board session link"
          >
            {coopCopied
              ? 'Co-Op Link Copied'
              : coopRoomId
                ? `Co-Op (${coopPeers || 1}${coopConnected ? ' live' : ''})`
                : 'Start Co-Op'}
          </button>

          {/* 2D / 3D View Toggle */}
          <div
            className="inline-flex rounded-lg border border-dossier-border bg-obsidian-surface p-0.5"
            role="group"
            aria-label="Workspace view mode"
          >
            <button
              type="button"
              onClick={() => {
                setViewMode('2d');
                trackEvent(investigation?.id, 'mode_switched_2d_3d', { mode: '2d' });
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                viewMode === '2d'
                  ? 'bg-amber-dossier/20 text-amber-glow'
                  : 'text-dossier-muted hover:text-dossier-text'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              2D Room
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('3d');
                setContextLostNotice(false);
                setActiveTab('evidence');
                trackEvent(investigation?.id, 'mode_switched_2d_3d', { mode: '3d' });
              }}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                viewMode === '3d'
                  ? 'bg-amber-dossier/20 text-amber-glow'
                  : 'text-dossier-muted hover:text-dossier-text'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              3D Room
            </button>
                </div>

          {investigation?.id && (
            <AssistModeSelector
              mode={assistMode}
              onChange={setAssistMode}
              investigationId={investigation.id}
              compact
            />
          )}

          {demoMode ? (
            <button
              type="button"
              onClick={() => setDemoEvalOpen(true)}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Scale className="h-4 w-4" />
              Preview 4-Dimension Evaluation
            </button>
          ) : (
            investigation?.id && (
              <Link to={`/verdict/${investigation.id}`} className="btn-primary px-4 py-2 text-xs">
                <Scale className="h-4 w-4" />
                Submit Final Verdict
              </Link>
            )
          )}
              </div>
            </div>

      {/* Offline Mode Pill Banner */}
      {(!isOnline || usingCachedDossier) && (
        <div
          role="status"
          className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-dossier/40 bg-amber-dossier/10 px-3.5 py-1.5 font-mono text-[11px] text-amber-glow"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>
            Offline Mode — viewing cached case dossier; AI Mentor uses offline guide hints
          </span>
              </div>
      )}

      {/* WebGL Context-Loss Recovery Notice */}
      {contextLostNotice && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 px-4 py-2.5 text-xs text-amber-glow"
        >
          <span>3D view paused — switched to 2D Evidence Room. All notes and clues are intact.</span>
          <button
            type="button"
            onClick={() => setContextLostNotice(false)}
            className="rounded p-1 hover:bg-amber-dossier/20"
            aria-label="Dismiss notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
              </div>
      )}

      {/* Collapsible Case Briefing Header */}
      <section className="dossier-card overflow-hidden">
        <button
          type="button"
          onClick={() => setBriefingOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-obsidian-elevated/40"
          aria-expanded={briefingOpen}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="case-badge">{caseData?.category ?? 'Case File'}</span>
              <span className="rounded-full border border-dossier-border bg-obsidian px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-dossier-muted">
                {caseData?.difficulty ?? 'Standard'}
              </span>
                  </div>
            <h1 className="mt-2 truncate text-xl font-bold text-dossier-text sm:text-2xl">
              {caseData?.title ?? 'Active Investigation'}
            </h1>
                </div>

          <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-dossier-dim">
            {briefingOpen ? 'Hide Briefing' : 'Show Briefing'}
            {briefingOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {briefingOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden border-t border-dossier-border"
            >
              <div className="grid gap-4 px-5 py-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-dossier-dim">
                    Case Briefing
                  </span>
                  <p className="mt-1.5 text-sm leading-relaxed text-dossier-muted">
                    {caseData?.briefing}
                  </p>
                      </div>
                <div className="rounded-lg border border-amber-dossier/30 bg-amber-dossier/5 p-3.5">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-glow">
                    Investigation Objective
                  </span>
                  <p className="mt-1.5 text-xs leading-relaxed text-dossier-text">
                    {caseData?.objective}
                  </p>
                      </div>
                    </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Split-Panel Workspace */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Primary Tabbed Workspace */}
        <section className="lg:col-span-8">
          {/* Tab Bar */}
          <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-dossier-border pb-3">
            <button
              type="button"
              onClick={() => setInterrogationOpen(true)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-mono text-[11px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
            >
              Witness Terminal
            </button>
            {(import.meta.env.DEV || aiTelemetry) && (
              <AiTelemetryBadge telemetry={aiTelemetry} />
            )}
            {TABS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              const badgeCount =
                id === 'evidence'
                  ? evidence.length
                  : id === 'board'
                    ? connections.length
                    : noteText.trim().length > 0
                      ? '•'
                      : null;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? 'border-amber-dossier/40 bg-amber-dossier/15 text-amber-glow'
                      : 'border-transparent text-dossier-muted hover:bg-obsidian-surface hover:text-dossier-text'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                  {badgeCount !== null && (
                    <span className="rounded bg-obsidian px-1.5 py-0.5 font-mono text-[10px] text-dossier-dim">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
                </div>

          {/* Active Tab Panel */}
          <AnimatePresence mode="wait">
            {activeTab === 'evidence' && (
              <motion.div
                key="tab-evidence"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {viewMode === '3d' ? (
                  <SceneLoadErrorBoundary
                    onError={() => {
                      setViewMode('2d');
                      setHologramMentorOpen(false);
                      setContextLostNotice(true);
                    }}
                  >
                  <Suspense
                    fallback={
                      <div className="dossier-card flex h-[460px] flex-col items-center justify-center gap-3 bg-obsidian text-dossier-muted">
                        <Loader2 className="h-7 w-7 animate-spin text-amber-glow" />
                        <p className="font-mono text-xs uppercase tracking-[0.2em]">
                          Entering Investigation Room...
                        </p>
                            </div>
                    }
                  >
                    <div
                      className="relative w-full"
                      style={{ position: 'relative', width: '100%', height: '65vh', minHeight: '500px' }}
                    >
                      <InvestigationScene
                        caseData={caseData}
                        evidence={evidence}
                        connections={connections}
                        viewedIds={viewedIds}
                        relevantIds={relevantIds}
                        activeEvidenceId={inspectedItem?.id ?? null}
                        hintsUsed={mentorInteractions.reduce(
                          (max, item) => Math.max(max, Number(item.hint_level) || 0),
                          0,
                        )}
                        assistMode={assistMode}
                        onSelectEvidence={handleInspectEvidence}
                        onManageConnections={() => setClueModalOpen(true)}
                        onOpenMentor={() => setHologramMentorOpen((prev) => !prev)}
                        isMentorThinking={mentorThinking}
                        isMentorOpen={hologramMentorOpen}
                        onOpenWitness={() => setInterrogationOpen(true)}
                        isWitnessOpen={interrogationOpen}
                        externalPreset={cameraPreset}
                        externalPresetKey={cameraPresetKey}
                        onRestartTour={() => setTourOpen(true)}
                        onFallbackTo2D={() => setViewMode('2d')}
                        onContextLost={() => {
                          setViewMode('2d');
                          setHologramMentorOpen(false);
                          setContextLostNotice(true);
                        }}
                      />

                      {/* 3D Zoom Inspection Drawer with Pinpoint Annotations */}
                      <InspectionOverlay
                        item={inspectedItem}
                        index={inspectedIndex >= 0 ? inspectedIndex : 0}
                        isKeyClue={inspectedItem ? relevantIds.has(inspectedItem.id) : false}
                        annotationText={
                          inspectedItem
                            ? annotationsByEvidence[inspectedItem.id]?.annotation_text ?? ''
                            : ''
                        }
                        onSaveAnnotation={handleSaveAnnotation}
                        onClose={() => setInspectedItem(null)}
                      />

                      {/* Docked Glassmorphic Holographic Mentor Overlay */}
                      <AnimatePresence>
                        {hologramMentorOpen && (
                          <motion.div
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 16 }}
                            transition={{ duration: 0.2 }}
                            className="absolute right-3 top-14 z-20 w-[340px] max-w-[calc(100%-1.5rem)]"
                          >
                            <MentorChat
                              investigationId={investigation?.id}
                              initialMessages={mentorInteractions}
                              viewedCount={viewedIds.size}
                              totalEvidence={evidence.length}
                              relevantCount={relevantIds.size}
                              connectionCount={connections.length}
                              activeEvidenceId={inspectedItem?.id ?? null}
                              variant="hologram"
                              onThinkingChange={setMentorThinking}
                              onMessagesChange={setMentorInteractions}
                              onSendMessage={demoMode ? sendDemoMentorMessage : undefined}
                              onClose={() => setHologramMentorOpen(false)}
                            />
                          </motion.div>
                        )}
                      </AnimatePresence>
                          </div>
                  </Suspense>
                  </SceneLoadErrorBoundary>
                ) : evidence.length === 0 ? (
                  <div className="dossier-card p-8 text-center text-sm text-dossier-muted">
                    No evidence items attached to this case yet.
                        </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {evidence.map((item, idx) => (
                      <EvidenceCard
                        key={item.id}
                        item={item}
                        index={idx}
                        viewed={viewedIds.has(item.id)}
                        relevant={relevantIds.has(item.id)}
                        locked={Boolean(item.locked_until_link) && connections.length === 0}
                        onInspect={handleInspectEvidence}
                      />
                    ))}
                        </div>
                )}
              </motion.div>
            )}

            {activeTab === 'board' && (
              <motion.div
                key="tab-board"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                <ClueBoard
                  evidence={evidence}
                  connections={connections}
                  assistMode={assistMode}
                  onConnect={handleConnectClues}
                  onDelete={handleDeleteConnection}
                  isSaving={isConnecting}
                  deletingId={deletingConnectionId}
                />
              </motion.div>
            )}

            {activeTab === 'notes' && (
              <motion.div
                key="tab-notes"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="dossier-card p-5"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-dossier-muted">
                      Field Notes & Hypotheses
                    </h3>
                    <p className="mt-1 text-xs text-dossier-dim">
                      Auto-saves shortly after you stop typing.
                    </p>
                        </div>

                  <div className="flex items-center gap-3">
                    {saveState === 'saving' && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-amber-glow">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Saving...
                      </span>
                    )}
                    {saveState === 'saved' && (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                        Saved{formattedSavedTime ? ` ${formattedSavedTime}` : ''}
                      </span>
                    )}
                    {saveState === 'dirty' && (
                      <span className="font-mono text-[11px] text-dossier-dim">Unsaved changes</span>
                    )}
                    {saveState === 'error' && (
                      <span className="font-mono text-[11px] text-rose-400">Save failed</span>
                    )}

                    <button
                      type="button"
                      onClick={handleSaveHypothesisSnapshot}
                      disabled={noteText.trim().length < 5}
                      className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"
                      title="Record a timestamped snapshot of your current theory"
                    >
                      <BookmarkPlus className="h-3.5 w-3.5 text-amber-glow" />
                      {snapshotSavedMsg ? 'Snapshot Saved' : 'Save Hypothesis Snapshot'}
                    </button>

                    <button
                      type="button"
                      onClick={() => persistNotes(noteText)}
                      disabled={saveState === 'saving'}
                      className="btn-secondary px-3 py-1.5 text-xs"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Notes
                    </button>

                    <div
                      className="relative w-full"
                      style={{ position: 'relative', width: '100%', height: '65vh', minHeight: '500px' }}
                    >
                      <button
                        type="button"
                        onClick={() => setExportMenuOpen((prev) => !prev)}
                        aria-haspopup="menu"
                        aria-expanded={exportMenuOpen}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Download className="h-3.5 w-3.5 text-amber-glow" />
                        Export Notes
                        <ChevronDown className="h-3 w-3" />
                      </button>

                      {exportMenuOpen && (
                        <div
                          role="menu"
                          className="absolute right-0 top-full z-20 mt-1.5 w-48 rounded-lg border border-dossier-border bg-obsidian-surface p-1 shadow-dossier"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              exportAsMarkdown(
                                caseData,
                                noteText,
                                hypothesisSnapshots,
                                connections,
                                mentorInteractions,
                                evidence,
                              );
                              setExportMenuOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left font-mono text-[11px] text-dossier-text transition-colors hover:bg-obsidian"
                          >
                            <span>Markdown Dossier</span>
                            <span className="text-amber-glow">.md</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              exportAsJSON(
                                caseData,
                                noteText,
                                hypothesisSnapshots,
                                connections,
                                mentorInteractions,
                              );
                              setExportMenuOpen(false);
                            }}
                            className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left font-mono text-[11px] text-dossier-text transition-colors hover:bg-obsidian"
                          >
                            <span>Structured Data</span>
                            <span className="text-amber-glow">.json</span>
                          </button>
                        </div>
                      )}
                    </div>
                        </div>
                      </div>

                {hypothesisSnapshots.length > 0 && (
                  <p className="mb-2 font-mono text-[10px] text-amber-glow">
                    {hypothesisSnapshots.length} hypothesis{' '}
                    {hypothesisSnapshots.length === 1 ? 'snapshot' : 'snapshots'} logged for
                    post-case replay.
                  </p>
                )}

                <textarea
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  rows={12}
                  placeholder="Record key timestamps, contradictions, suspect eliminations, and your working hypothesis..."
                  className="w-full resize-y rounded-lg border border-dossier-border bg-obsidian p-4 font-sans text-sm leading-relaxed text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none focus:ring-1 focus:ring-amber-dossier"
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Right-Hand AI Mentor Chat Panel */}
        <aside className="lg:col-span-4">
          <MentorChat
            investigationId={investigation?.id}
            initialMessages={mentorInteractions}
            viewedCount={viewedIds.size}
            totalEvidence={evidence.length}
            relevantCount={relevantIds.size}
            connectionCount={connections.length}
            activeEvidenceId={inspectedItem?.id ?? null}
            assistMode={assistMode}
            onThinkingChange={setMentorThinking}
            onMessagesChange={setMentorInteractions}
            onSendMessage={demoMode ? sendDemoMentorMessage : undefined}
          />
        </aside>
            </div>

      {/* 2D Evidence Detail Inspector Modal */}
      <EvidenceInspectorModal
        item={viewMode === '2d' ? inspectedItem : null}
        index={inspectedIndex >= 0 ? inspectedIndex : 0}
        relevant={inspectedItem ? relevantIds.has(inspectedItem.id) : false}
        annotationText={
          inspectedItem ? annotationsByEvidence[inspectedItem.id]?.annotation_text ?? '' : ''
        }
        onToggleRelevant={handleToggleRelevant}
        onSaveAnnotation={handleSaveAnnotation}
        onOpenLogViewer={(evItem) => {
          setInspectedItem(null);
          setLogViewerItem(evItem);
        }}
        onClose={() => setInspectedItem(null)}
      />

      <LogViewerModal
        item={logViewerItem}
        onPinLine={(line) => {
          setNoteText((prev) => (prev ? `${prev}\n- ${line}` : `- ${line}`));
          broadcastEvent('note_pinned', { line });
        }}
        onClose={() => setLogViewerItem(null)}
      />

      {/* 3D Manage Connections Modal (synced live with 2D ClueBoard state) */}
      <AnimatePresence>
        {clueModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setClueModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              role="dialog"
              aria-modal="true"
              aria-label="Manage 3D Evidence Board Connections"
              className="dossier-card max-h-[85vh] w-full max-w-3xl overflow-y-auto bg-obsidian-surface p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between border-b border-dossier-border pb-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-glow">
                    Live Sync // 3D & 2D Clue Board
                  </span>
                  <h2 className="mt-1 text-lg font-semibold text-dossier-text">
                    Manage Clue Connections
                  </h2>
                      </div>
                <button
                  type="button"
                  onClick={() => setClueModalOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dossier-border text-dossier-muted hover:text-dossier-text"
                  aria-label="Close clue connections modal"
                >
                  <X className="h-4 w-4" />
                </button>
                    </div>

              <ClueBoard
                evidence={evidence}
                connections={connections}
                assistMode={assistMode}
                onConnect={handleConnectClues}
                onDelete={handleDeleteConnection}
                isSaving={isConnecting}
                deletingId={deletingConnectionId}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Demo 4-Dimension Evaluation Preview Modal */}
      <AnimatePresence>
        {demoEvalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
            onClick={() => setDemoEvalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              role="dialog"
              aria-modal="true"
              aria-label="Sample 4-Dimension Evaluation Preview"
              className="dossier-card w-full max-w-lg space-y-5 bg-obsidian-surface p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-dossier-border pb-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-amber-glow">
                    Sandbox Preview
                  </span>
                  <h2 className="mt-1 text-lg font-semibold text-dossier-text">
                    4-Dimension Evaluation Preview
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDemoEvalOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dossier-border text-dossier-muted hover:text-dossier-text"
                  aria-label="Close preview"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                {[
                  { label: 'Conclusion Quality (30%)', score: 88 },
                  { label: 'Evidence Usage (30%)', score: Math.min(100, 40 + relevantIds.size * 15) },
                  { label: 'Logical Reasoning (25%)', score: Math.min(100, 50 + connections.length * 15) },
                  { label: 'Explanation Quality (15%)', score: noteText.trim().length > 20 ? 85 : 55 },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="mb-1 flex justify-between">
                      <span className="text-dossier-text">{row.label}</span>
                      <span className="font-mono text-amber-glow">{row.score}/100</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-obsidian">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-dossier to-amber-glow"
                        style={{ width: `${row.score}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-xs leading-relaxed text-dossier-muted">
                You are in <strong className="text-dossier-text">Demo Mode</strong>. Sign in to
                submit your real verdict, unlock practice badges, and update your 7-skill Radar Chart.
              </p>

              <div className="flex flex-wrap justify-end gap-2 border-t border-dossier-border pt-4">
                <button
                  type="button"
                  onClick={() => setDemoEvalOpen(false)}
                  className="btn-secondary text-xs"
                >
                  Keep Exploring
                </button>
                <Link to="/login" className="btn-primary text-xs">
                  Sign In to Save Progress
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* First-Time Investigator Onboarding Tour */}
      <OnboardingTour open={!loading && !loadError && tourOpen} onClose={() => setTourOpen(false)} />

      {/* 3D Voice Witness / Suspect Interrogation Drawer */}
      <Suspense fallback={null}>
        <InterrogationModal
          isOpen={interrogationOpen}
          onClose={() => setInterrogationOpen(false)}
          investigationId={investigation?.id}
          witnessName="On-Duty Witness"
          demoMode={demoMode}
          onTelemetryUpdate={(t) => setAiTelemetry(t)}
          onPinQuote={(quote) => {
            setNoteText((prev) => (prev ? `${prev}\n[PINNED WITNESS QUOTE] ${quote}` : `[PINNED WITNESS QUOTE] ${quote}`));
            setA11yAnnouncement('Pinned witness quote to investigation notes');
          }}
        />
      </Suspense>
    </div>
  );
}
