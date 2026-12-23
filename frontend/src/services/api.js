import { supabase } from './supabaseClient.js';
import { clearUserSessionData } from '../utils/sessionCleanup.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000').replace(
  /\/+$/,
  '',
);

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', requestId = null, details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
  }
}

async function getAccessToken() {
  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  return data?.session?.access_token ?? null;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, signal, skipAuth = false } = options;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (body !== undefined && body !== null) {
    requestHeaders['Content-Type'] = 'application/json';
  }

  if (!skipAuth) {
    const token = await getAccessToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
      method,
      headers: requestHeaders,
      body: body !== undefined && body !== null ? JSON.stringify(body) : undefined,
      credentials: 'include',
      signal,
    });
  } catch (networkError) {
    if (networkError.name === 'AbortError') {
      throw networkError;
    }

    throw new ApiError('Unable to reach the CASE ZERO API server. Ensure the backend is running.', {
      status: 0,
      code: 'NETWORK_ERROR',
    });
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      clearUserSessionData();
    }
    const message =
      payload?.error?.message ?? payload?.message ?? `Request failed with status ${response.status}`;
    const code = payload?.error?.code ?? 'REQUEST_FAILED';
    const requestId = payload?.error?.requestId ?? response.headers.get('X-Request-Id');

    throw new ApiError(message, {
      status: response.status,
      code,
      requestId,
      details: payload,
    });
  }

  return payload;
}

export const api = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) => apiRequest(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' }),
};

export function fetchCases({ category, difficulty, signal } = {}) {
  const params = new URLSearchParams();
  if (category && category !== 'All') params.set('category', category);
  if (difficulty && difficulty !== 'All') params.set('difficulty', difficulty);
  const query = params.toString();
  return api.get(`/api/cases${query ? `?${query}` : ''}`, { signal, skipAuth: true });
}

export function fetchRecommendedCase(signal) {
  return api.get('/api/cases/recommended', { signal });
}

export function fetchDailyCase(signal) {
  return api.get('/api/cases/daily', { signal, skipAuth: true });
}

export function fetchBookmarks(signal) {
  return api.get('/api/cases/bookmarks', { signal });
}

export function toggleCaseBookmark(caseId) {
  return api.post(`/api/cases/${caseId}/bookmark`, {});
}

export function fetchDemoCase(signal) {
  return api.get('/api/demo/case', { signal, skipAuth: true });
}

export function fetchAchievements(signal) {
  return api.get('/api/analytics/achievements', { signal });
}

export function fetchFunnelAnalytics(signal) {
  return api.get('/api/analytics/funnel', { signal });
}

export function fetchCaseBenchmarks(caseId, signal) {
  return api.get(`/api/analytics/benchmarks/${caseId}`, { signal });
}

export function fetchCaseLeaderboard(caseId, signal) {
  return api.get(`/api/analytics/leaderboard/${caseId}`, { signal });
}

export function updateLeaderboardOptIn({ optIn, publicAlias }) {
  return api.patch('/api/analytics/leaderboard-opt-in', {
    opt_in: Boolean(optIn),
    public_alias: publicAlias,
  });
}

export function fetchAnnotations(investigationId, signal) {
  return api.get(`/api/investigations/${investigationId}/annotations`, { signal });
}

export function upsertAnnotation(investigationId, evidenceId, { annotationText, isKeyClue }) {
  return api.put(`/api/investigations/${investigationId}/annotations/${evidenceId}`, {
    annotation_text: annotationText,
    is_key_clue: Boolean(isKeyClue),
  });
}

export function startInvestigation(caseId) {
  return api.post('/api/investigations', { caseId });
}

export function fetchInvestigation(id, signal) {
  return api.get(`/api/investigations/${id}`, { signal });
}

export function fetchCase(caseId, signal) {
  return api.get(`/api/cases/${caseId}`, { signal, skipAuth: true });
}

export function fetchCaseEvidence(caseId, signal) {
  return api.get(`/api/cases/${caseId}/evidence`, { signal, skipAuth: true });
}

export function saveInvestigationNotes(investigationId, noteText) {
  return api.patch(`/api/investigations/${investigationId}/notes`, { note_text: noteText });
}

export function createClueConnection(investigationId, { evidenceAId, evidenceBId, userLabel }) {
  return api.post(`/api/investigations/${investigationId}/connections`, {
    evidence_a_id: evidenceAId,
    evidence_b_id: evidenceBId,
    user_label: userLabel,
  });
}

export function deleteClueConnection(investigationId, connectionId) {
  return api.delete(`/api/investigations/${investigationId}/connections/${connectionId}`);
}

export function sendMentorMessage({
  investigationId,
  message = '',
  requestHint = false,
  activeEvidenceId = null,
  assistMode = 'standard',
}) {
  return api.post('/api/mentor/message', {
    investigationId,
    message,
    requestHint,
    activeEvidenceId,
    assistMode,
  });
}

export function fetchSkillAnalytics(signal) {
  return api.get('/api/analytics/skills', { signal });
}

export function submitVerdict(
  investigationId,
  { verdict, explanation, selectedEvidenceIds, elapsedSeconds = null },
) {
  return api.post(`/api/investigations/${investigationId}/submit`, {
    verdict,
    explanation,
    selected_evidence_ids: selectedEvidenceIds ?? [],
    elapsed_seconds: elapsedSeconds,
  });
}

export function fetchVerdictEvaluation(investigationId, signal) {
  return api.get(`/api/investigations/${investigationId}/evaluation`, { signal });
}

export function generateMiniDrill(investigationId) {
  return api.post(`/api/investigations/${investigationId}/drill`, {});
}

export function createDraftCase(payload) {
  return api.post('/api/admin/cases', payload);
}

export function saveCaseEvidence(caseId, items) {
  return api.post(`/api/admin/cases/${caseId}/evidence`, { items });
}

export function saveCaseRubric(caseId, payload) {
  return api.put(`/api/admin/cases/${caseId}/rubric`, payload);
}

export function publishCase(caseId) {
  return api.post(`/api/admin/cases/${caseId}/publish`, {});
}

export function generateAiDraftCase({ topic, category, difficulty }) {
  return api.post('/api/admin/cases/generate', { topic, category, difficulty });
}

export function fetchAdminSystemStatus(signal) {
  return api.get('/api/admin/system-status', { signal });
}

export function fetchEducatorCohorts(signal) {
  return api.get('/api/cohorts', { signal });
}

export function createCohort(name) {
  return api.post('/api/cohorts', { name });
}

export function fetchCohortAnalytics(cohortId, signal) {
  return api.get(`/api/cohorts/${cohortId}/analytics`, { signal });
}

export function generateCaseFromReport(payload) {
  return api.post('/api/generate-case', payload);
}

export function interrogateWitness(payload) {
  return api.post('/api/interrogate', payload);
}

export function fetchAiTelemetry(signal) {
  return api.get('/api/admin/ai-telemetry', { signal });
}
