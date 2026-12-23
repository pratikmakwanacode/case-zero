import { getActiveSupabaseClient, isSupabaseConfigured } from '../config/supabase.js';
import { getCircuitBreakerStatus } from '../services/circuitBreaker.js';
import { getAiTelemetrySnapshot, isOpenRouterConfigured } from '../services/openRouterService.js';

/**
 * GET /api/admin/system-status
 * Returns a secret-free operational snapshot for the AdminStudio header strip.
 */
export async function getAdminSystemStatus(_req, res) {
  let dbConnected = false;
  let publishedCases = 0;
  let totalInvestigations = 0;
  let recentFallbackCount24h = 0;

  const client = getActiveSupabaseClient();
  if (isSupabaseConfigured && client) {
    try {
      const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

      const [casesRes, invRes, fallbackRes] = await Promise.all([
        client
          .from('cases')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'published'),
        client.from('investigations').select('id', { count: 'exact', head: true }),
        client
          .from('mentor_interactions')
          .select('id', { count: 'exact', head: true })
          .gte('created_at', sinceIso)
          .ilike('model', '%fallback%'),
      ]);

      if (!casesRes.error) {
        dbConnected = true;
        publishedCases = casesRes.count ?? 0;
      }
      if (!invRes.error) {
        totalInvestigations = invRes.count ?? 0;
      }
      if (!fallbackRes.error) {
        recentFallbackCount24h = fallbackRes.count ?? 0;
      }
    } catch {
      dbConnected = false;
    }
  }

  return res.status(200).json({
    server: {
      status: 'ok',
      uptime_seconds: Math.round(process.uptime()),
      node_version: process.version,
    },
    database: {
      connected: dbConnected,
      published_cases: publishedCases,
      total_investigations: totalInvestigations,
    },
    ai_gateway: {
      configured: isOpenRouterConfigured('mentor'),
      model_alias: process.env.OPENROUTER_MODEL || 'unset',
      recent_fallback_count_24h: recentFallbackCount24h,
      circuit_breaker: getCircuitBreakerStatus(),
      telemetry: getAiTelemetrySnapshot(),
    },
  });
}
