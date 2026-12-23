import { api } from '../services/api.js';

/**
 * Fire-and-forget privacy-safe funnel telemetry (no PII).
 */
export function trackEvent(investigationId, eventType, payload = {}) {
  if (!investigationId || investigationId === 'demo-sandbox') return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  api
    .post(`/api/investigations/${investigationId}/events`, {
      event_type: eventType,
      payload,
    })
    .catch(() => {
      // Non-blocking: telemetry must never interrupt investigation flow
    });
}
