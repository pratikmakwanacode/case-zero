import crypto from 'node:crypto';
import { getActiveSupabaseClient, isSupabaseConfigured } from '../config/supabase.js';

const GENESIS_HASH = 'GENESIS';

const FORBIDDEN_METADATA_KEYS = new Set([
  'email',
  'full_name',
  'name',
  'password',
  'token',
  'apikey',
  'api_key',
  'openrouter_api_key',
  'supabase_service_role_key',
  'message',
  'rawmessage',
  'prompt',
  'content',
  'note_text',
]);

// In-memory chain used when Supabase is unconfigured (e.g., local test harness)
const localAuditChain = [];
let forceLocalAuditForTest = false;

export function __setUseLocalAuditForTest(enabled) {
  forceLocalAuditForTest = Boolean(enabled);
}

export function __resetLocalAuditChainForTest() {
  localAuditChain.length = 0;
}

export function __getLocalAuditChainForTest() {
  return localAuditChain;
}

/**
 * Deterministic canonical JSON serialization with sorted keys.
 */
export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }
  const keys = Object.keys(value).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`).join(',')}}`;
}

/**
 * Strips PII, API keys, and full user chat messages from audit metadata.
 */
export function sanitizeAuditMetadata(metadata = {}) {
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    return {};
  }

  const clean = {};
  for (const [key, val] of Object.entries(metadata)) {
    if (FORBIDDEN_METADATA_KEYS.has(key.toLowerCase())) {
      continue;
    }
    if (typeof val === 'string') {
      if (val.includes('sk-or-') || val.length > 120) {
        continue;
      }
      clean[key] = val;
    } else if (typeof val === 'number' || typeof val === 'boolean' || val === null) {
      clean[key] = val;
    }
  }
  return clean;
}

export function computeEntryHash(prevHash, entryPayload) {
  return crypto
    .createHash('sha256')
    .update(`${prevHash}${canonicalJson(entryPayload)}`)
    .digest('hex');
}

/**
 * Appends a tamper-evident SHA-256 hash-chained security event.
 * Never throws to avoid disrupting primary request handling.
 */
export async function recordSecurityEvent({
  eventType,
  userId = null,
  investigationId = null,
  severity = 'info',
  metadata = {},
}) {
  try {
    const safeMetadata = sanitizeAuditMetadata(metadata);
    const createdAt = new Date().toISOString();
    const client = getActiveSupabaseClient();

    if (!forceLocalAuditForTest && isSupabaseConfigured && client) {
      const { data: latestRow } = await client
        .from('security_audit_logs')
        .select('entry_hash')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      const prevHash = latestRow?.entry_hash || GENESIS_HASH;
      const entryPayload = {
        event_type: eventType,
        actor_user_id: userId,
        target_investigation_id: investigationId,
        severity,
        metadata_json: safeMetadata,
        created_at: createdAt,
      };
      const entryHash = computeEntryHash(prevHash, entryPayload);

      await client.from('security_audit_logs').insert({
        ...entryPayload,
        prev_hash: prevHash,
        entry_hash: entryHash,
      });

      return { recorded: true, entry_hash: entryHash };
    }

    const prevHash =
      localAuditChain.length > 0
        ? localAuditChain[localAuditChain.length - 1].entry_hash
        : GENESIS_HASH;

    const entryPayload = {
      event_type: eventType,
      actor_user_id: userId,
      target_investigation_id: investigationId,
      severity,
      metadata_json: safeMetadata,
      created_at: createdAt,
    };
    const entryHash = computeEntryHash(prevHash, entryPayload);

    localAuditChain.push({
      id: crypto.randomUUID(),
      ...entryPayload,
      prev_hash: prevHash,
      entry_hash: entryHash,
    });

    return { recorded: true, entry_hash: entryHash };
  } catch {
    return { recorded: false };
  }
}

/**
 * Verifies the SHA-256 hash chain across all recorded security_audit_logs.
 */
export async function verifyAuditChain() {
  const client = getActiveSupabaseClient();
  let rows = localAuditChain;

  if (!forceLocalAuditForTest && isSupabaseConfigured && client) {
    const { data, error } = await client
      .from('security_audit_logs')
      .select(
        'id, event_type, actor_user_id, target_investigation_id, severity, metadata_json, prev_hash, entry_hash, created_at',
      )
      .order('created_at', { ascending: true });

    if (error) throw error;
    rows = data ?? [];
  }

  let expectedPrevHash = GENESIS_HASH;
  for (const row of rows) {
    if (row.prev_hash !== expectedPrevHash) {
      return {
        valid: false,
        entries_checked: rows.length,
        broken_at_id: row.id,
      };
    }

    const recomputed = computeEntryHash(row.prev_hash, {
      event_type: row.event_type,
      actor_user_id: row.actor_user_id ?? null,
      target_investigation_id: row.target_investigation_id ?? null,
      severity: row.severity,
      metadata_json: row.metadata_json ?? {},
      created_at: row.created_at,
    });

    if (recomputed !== row.entry_hash) {
      return {
        valid: false,
        entries_checked: rows.length,
        broken_at_id: row.id,
      };
    }

    expectedPrevHash = row.entry_hash;
  }

  return {
    valid: true,
    entries_checked: rows.length,
  };
}
