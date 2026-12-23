import { recordSecurityEvent } from './securityAuditLog.js';

const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 60_000;

let state = 'CLOSED'; // 'CLOSED' | 'OPEN' | 'HALF_OPEN'
let consecutiveFailures = 0;
let nextProbeAt = null;
let probeInFlight = false;

export function __resetCircuitBreakerForTest() {
  state = 'CLOSED';
  consecutiveFailures = 0;
  nextProbeAt = null;
  probeInFlight = false;
}

export function __forceCircuitOpenForTest(cooldownMs = COOLDOWN_MS) {
  state = 'OPEN';
  consecutiveFailures = FAILURE_THRESHOLD;
  nextProbeAt = Date.now() + cooldownMs;
  probeInFlight = false;
}

export function getCircuitBreakerStatus() {
  return {
    state,
    consecutiveFailures,
    nextProbeAt: nextProbeAt ? new Date(nextProbeAt).toISOString() : null,
  };
}

export function canAttemptAiRequest() {
  if (state === 'CLOSED') {
    return { allowed: true, state };
  }

  const now = Date.now();
  if (state === 'OPEN') {
    if (nextProbeAt && now >= nextProbeAt) {
      state = 'HALF_OPEN';
      probeInFlight = true;
      return { allowed: true, state: 'HALF_OPEN' };
    }
    return { allowed: false, state: 'OPEN', reason: 'circuit_open' };
  }

  // HALF_OPEN: allow only 1 concurrent probe
  if (!probeInFlight) {
    probeInFlight = true;
    return { allowed: true, state: 'HALF_OPEN' };
  }

  return { allowed: false, state: 'HALF_OPEN', reason: 'circuit_open' };
}

export function recordAiSuccess() {
  const previousState = state;
  state = 'CLOSED';
  consecutiveFailures = 0;
  nextProbeAt = null;
  probeInFlight = false;

  if (previousState !== 'CLOSED') {
    recordSecurityEvent({
      eventType: 'ai_circuit_recovered',
      severity: 'info',
      metadata: { previous_state: previousState },
    });
  }
}

export function recordAiFailure(cooldownMs = COOLDOWN_MS) {
  consecutiveFailures += 1;
  probeInFlight = false;

  if (state === 'HALF_OPEN' || consecutiveFailures >= FAILURE_THRESHOLD) {
    state = 'OPEN';
    nextProbeAt = Date.now() + cooldownMs;
  }
}
