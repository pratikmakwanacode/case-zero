import { getSupabaseAdmin } from '../config/supabase.js';
import { recordSecurityEvent } from '../services/securityAuditLog.js';
import { createHttpError, isValidUuid } from '../utils/validation.js';

const AI_WINDOW_MS = 10 * 60 * 1000;
const MAX_AI_CALLS_PER_TARGET = 20;
const targetAiUsage = new Map();

export function __resetSandboxQuotaForTest() {
  targetAiUsage.clear();
}

/**
 * Per-target sandboxing middleware.
 * Derives userId strictly from req.user.id (verified JWT), validates investigation ownership,
 * and freezes req.sandbox for downstream controllers.
 */
export function requireInvestigationSandbox({ source = 'params' } = {}) {
  return async (req, _res, next) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw createHttpError(401, 'UNAUTHORIZED', 'Authentication required');
      }

      const rawId =
        source === 'body' ? req.body?.investigationId : req.params?.id;

      if (!isValidUuid(rawId)) {
        if (source === 'body') {
          throw createHttpError(400, 'INVALID_INVESTIGATION_ID', 'A valid investigationId UUID is required');
        }
        throw createHttpError(404, 'INVESTIGATION_NOT_FOUND', 'Investigation not found');
      }

      const supabase = getSupabaseAdmin();
      const { data: investigation, error } = await supabase
        .from('investigations')
        .select('id, user_id, case_id, status, started_at, completed_at')
        .eq('id', rawId)
        .maybeSingle();

      if (error) {
        throw error;
      }

      if (!investigation) {
        throw createHttpError(404, 'INVESTIGATION_NOT_FOUND', 'Investigation not found');
      }

      if (investigation.user_id !== userId) {
        recordSecurityEvent({
          eventType: 'sandbox_violation',
          userId,
          investigationId: investigation.id,
          severity: 'warn',
          metadata: { reason: 'cross_user_access' },
        });
        throw createHttpError(403, 'FORBIDDEN', 'You do not have access to this investigation');
      }

      req.sandbox = Object.freeze({
        userId,
        investigationId: investigation.id,
        caseId: investigation.case_id,
        status: investigation.status,
        mode: 'investigation',
      });

      return next();
    } catch (err) {
      return next(err);
    }
  };
}

/**
 * Enforces an in-memory per-user + per-target AI call cap (20 calls / 10 min).
 */
export function enforceSandboxAiQuota(req, _res, next) {
  try {
    const userId = req.sandbox?.userId ?? req.user?.id;
    const investigationId = req.sandbox?.investigationId ?? req.body?.investigationId;

    if (!userId || !investigationId) {
      return next();
    }

    const key = `${userId}:${investigationId}`;
    const now = Date.now();
    const record = targetAiUsage.get(key);

    if (!record || now - record.windowStart >= AI_WINDOW_MS) {
      targetAiUsage.set(key, { count: 1, windowStart: now });
      return next();
    }

    if (record.count >= MAX_AI_CALLS_PER_TARGET) {
      recordSecurityEvent({
        eventType: 'rate_limit_triggered',
        userId,
        investigationId,
        severity: 'warn',
        metadata: { reason: 'ai_target_quota_exceeded' },
      });
      throw createHttpError(
        429,
        'AI_TARGET_QUOTA_EXCEEDED',
        'Investigation AI call limit reached (20 calls per 10 minutes). Please review your evidence before asking again.',
      );
    }

    record.count += 1;
    return next();
  } catch (err) {
    return next(err);
  }
}
