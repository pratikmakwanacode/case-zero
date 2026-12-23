import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Filter, FolderOpen } from 'lucide-react';
import CaseCard from '../components/CaseCard.jsx';
import CasePreviewModal from '../components/CasePreviewModal.jsx';
import { saveAssistMode } from '../components/AssistModeSelector.jsx';
import { CardGridSkeleton } from '../components/Skeleton.jsx';
import { fetchBookmarks, fetchCases, startInvestigation, toggleCaseBookmark } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORIES = ['All', 'Logical Mystery', 'Scientific Mystery', 'Digital Literacy'];
const DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Advanced'];

// Fallback display records when backend/Supabase env is not yet running locally
const FALLBACK_CASES = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    title: 'The Missing Exhibition Artifact',
    category: 'Logical Mystery',
    difficulty: 'Beginner',
    briefing:
      'Before opening night at the Alderbrook Civic Museum, curators discovered the Meridian Brass Astrolabe missing from Display Case B with no broken glass.',
    objective:
      'Determine who removed the artifact, why it was not an external theft, and which records prove it.',
  },
  {
    id: '20000000-0000-4000-8000-000000000002',
    title: 'The Disappearing Water',
    category: 'Scientific Mystery',
    difficulty: 'Intermediate',
    briefing:
      'Northbridge Community Greenhouse loses ~380 liters overnight from its open rooftop tank even with the irrigation valve closed.',
    objective:
      'Isolate the scientifically supported mechanism behind the loss and rule out competing hypotheses.',
  },
  {
    id: '30000000-0000-4000-8000-000000000003',
    title: 'The Suspicious Email',
    category: 'Digital Literacy',
    difficulty: 'Intermediate',
    briefing:
      'An accounting coordinator received an urgent wire-update request appearing to come from the CFO ahead of a Friday cutoff.',
    objective:
      'Assess whether the message is authentic, cite technical indicators, and identify the proper verification step.',
  },
];

export default function CaseLibrary() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [cases, setCases] = useState([]);
  const [category, setCategory] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [error, setError] = useState('');
  const [startingCaseId, setStartingCaseId] = useState(null);
  const [previewDossier, setPreviewDossier] = useState(null);
  const [bookmarkedIds, setBookmarkedIds] = useState(() => new Set());

  useEffect(() => {
    if (!isAuthenticated) {
      setBookmarkedIds(new Set());
      return undefined;
    }
    const controller = new AbortController();
    fetchBookmarks(controller.signal)
      .then((res) => {
        if (!controller.signal.aborted && Array.isArray(res?.bookmarks)) {
          setBookmarkedIds(new Set(res.bookmarks));
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isAuthenticated]);

  async function handleToggleBookmark(caseId) {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(caseId)) next.delete(caseId);
      else next.add(caseId);
      return next;
    });
    try {
      const res = await toggleCaseBookmark(caseId);
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        if (res?.bookmarked) next.add(caseId);
        else next.delete(caseId);
        return next;
      });
    } catch {
      // Revert silently if request fails
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchCases({ category, difficulty, signal: controller.signal })
      .then((data) => {
        setCases(data?.cases ?? []);
        setUsingFallback(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setCases(FALLBACK_CASES);
        setUsingFallback(true);
        setError(
          'Live API is unavailable right now — showing local preview dossiers. Start the backend and configure Supabase to load live records.',
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [category, difficulty]);

  const visibleCases = useMemo(() => {
    return cases.filter((item) => {
      const catOk = category === 'All' || item.category === category;
      const diffOk = difficulty === 'All' || item.difficulty === difficulty;
      return catOk && diffOk;
    });
  }, [cases, category, difficulty]);

  async function handleStartInvestigation(dossier, assistMode = 'standard') {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/investigate/${dossier.id}` } });
      return;
    }

    setStartingCaseId(dossier.id);
    setError('');

    try {
      const res = await startInvestigation(dossier.id);
      if (res?.investigation?.id && assistMode) {
        saveAssistMode(res.investigation.id, assistMode);
      }
      navigate(`/investigate/${dossier.id}`);
    } catch (err) {
      setError(err.message ?? 'Could not start investigation. Please try again.');
    } finally {
      setStartingCaseId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 border-b border-dossier-border pb-6 md:flex-row md:items-end">
        <div>
          <span className="case-badge mb-3">
            <FolderOpen className="h-3.5 w-3.5" />
            Active Archive
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-dossier-text">Case Library</h1>
          <p className="mt-1 text-sm text-dossier-muted">
            Select a mystery dossier to inspect evidence, connect clues, and submit your verdict.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-dossier-dim">
            <Filter className="h-3.5 w-3.5" />
            <span className="font-mono uppercase tracking-wider">Filter</span>
          </div>

          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2 text-xs font-medium text-dossier-text focus:border-amber-dossier focus:outline-none"
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item === 'All' ? 'All Categories' : item}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="rounded-lg border border-dossier-border bg-obsidian-surface px-3 py-2 text-xs font-medium text-dossier-text focus:border-amber-dossier focus:outline-none"
          >
            {DIFFICULTIES.map((item) => (
              <option key={item} value={item}>
                {item === 'All' ? 'All Difficulties' : item}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-amber-dossier/40 bg-amber-dossier/10 p-3.5 text-xs text-amber-glow">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <CardGridSkeleton count={3} />
      ) : visibleCases.length === 0 ? (
        <div className="dossier-card mt-8 p-10 text-center">
          <p className="text-sm font-medium text-dossier-text">
            No cases match the selected filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setDifficulty('All');
            }}
            className="btn-secondary mt-4 text-xs"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleCases.map((dossier, index) => (
            <CaseCard
              key={dossier.id}
              dossier={dossier}
              index={index}
              isStarting={startingCaseId === dossier.id}
              bookmarked={bookmarkedIds.has(dossier.id)}
              onToggleBookmark={isAuthenticated ? handleToggleBookmark : undefined}
              onPreview={setPreviewDossier}
              onStart={handleStartInvestigation}
            />
          ))}
        </div>
      )}

      {usingFallback && !loading && (
        <p className="mt-6 font-mono text-[11px] text-dossier-dim">
          PREVIEW MODE // Showing the 3 seeded case summaries locally.
        </p>
      )}

      <CasePreviewModal
        dossier={previewDossier}
        isStarting={startingCaseId === previewDossier?.id}
        onClose={() => setPreviewDossier(null)}
        onLaunch={(dossier, chosenMode) => {
          setPreviewDossier(null);
          handleStartInvestigation(dossier, chosenMode);
        }}
      />
    </div>
  );
}
