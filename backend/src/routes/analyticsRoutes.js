import { Router } from 'express';
import { getSupabaseAdmin } from '../config/supabase.js';
import { requireAuth } from '../middleware/auth.js';
import { getUserAchievements } from '../services/achievementService.js';
import {
  getCaseBenchmarks,
  getUserAnalytics,
  getUserFunnelStats,
} from '../services/skillService.js';
import { createHttpError, isValidUuid } from '../utils/validation.js';

const router = Router();

router.use(requireAuth);

router.get('/skills', async (req, res, next) => {
  try {
    const [analytics, achievements] = await Promise.all([
      getUserAnalytics(req.user.id),
      getUserAchievements(req.user.id).catch(() => []),
    ]);
    return res.status(200).json({ ...analytics, achievements });
  } catch (err) {
    return next(err);
  }
});

router.get('/achievements', async (req, res, next) => {
  try {
    const achievements = await getUserAchievements(req.user.id);
    return res.status(200).json({ achievements });
  } catch (err) {
    return next(err);
  }
});

router.get('/funnel', async (req, res, next) => {
  try {
    const funnel = await getUserFunnelStats(req.user.id);
    return res.status(200).json(funnel);
  } catch (err) {
    return next(err);
  }
});

router.get('/benchmarks/:caseId', async (req, res, next) => {
  try {
    const { caseId } = req.params;
    if (!isValidUuid(caseId)) {
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
    }
    const benchmarks = await getCaseBenchmarks(caseId);
    return res.status(200).json(benchmarks);
  } catch (err) {
    return next(err);
  }
});

router.get('/leaderboard/:caseId', async (req, res, next) => {
  try {
    const { caseId } = req.params;
    if (!isValidUuid(caseId)) {
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    const supabase = getSupabaseAdmin();

    // Fetch completed investigations for this case alongside opted-in profile aliases only
    const { data: invRows, error: invError } = await supabase
      .from('investigations')
      .select('id, user_id, completed_at, profiles!inner(leaderboard_opt_in, public_alias)')
      .eq('case_id', caseId)
      .eq('status', 'completed')
      .eq('profiles.leaderboard_opt_in', true);

    if (invError) {
      if (['PGRST205', 'PGRST200', '42703'].includes(invError.code)) {
        return res.status(200).json({ leaderboard: [] });
      }
      throw invError;
    }
    const optedInInvs = invRows ?? [];
    if (optedInInvs.length === 0) {
      return res.status(200).json({ leaderboard: [] });
    }

    const invIds = optedInInvs.map((r) => r.id);

    const [subsRes, mentorRes] = await Promise.all([
      supabase
        .from('submissions')
        .select('id, investigation_id, evaluations(total_score, criterion_scores)')
        .in('investigation_id', invIds),
      supabase
        .from('mentor_interactions')
        .select('investigation_id, hint_level')
        .in('investigation_id', invIds),
    ]);

    if (subsRes.error) throw subsRes.error;
    if (mentorRes.error) throw mentorRes.error;

    const hintsByInv = new Map();
    for (const m of mentorRes.data ?? []) {
      const prev = hintsByInv.get(m.investigation_id) ?? 0;
      hintsByInv.set(m.investigation_id, Math.max(prev, Number(m.hint_level) || 0));
    }

    const evalByInv = new Map();
    for (const sub of subsRes.data ?? []) {
      const ev = Array.isArray(sub.evaluations) ? sub.evaluations[0] : sub.evaluations;
      if (ev) evalByInv.set(sub.investigation_id, ev);
    }

    const entries = optedInInvs
      .map((inv) => {
        const ev = evalByInv.get(inv.id);
        if (!ev) return null;
        const scores = ev.criterion_scores ?? {};
        const evidenceScore = Number(
          scores.evidence_usage?.score ?? scores.evidence_usage ?? 0,
        );
        const reasoningScore = Number(
          scores.logical_reasoning?.score ?? scores.logical_reasoning ?? 0,
        );
        const aliasRaw = inv.profiles?.public_alias;
        const alias =
          typeof aliasRaw === 'string' && aliasRaw.trim().length > 0
            ? aliasRaw.trim().slice(0, 28)
            : `Analyst-${inv.id.slice(0, 4).toUpperCase()}`;

        return {
          alias,
          total_score: Math.round(Number(ev.total_score) || 0),
          evidence_score: Math.round(evidenceScore),
          reasoning_score: Math.round(reasoningScore),
          hints_used: hintsByInv.get(inv.id) ?? 0,
          completed_at: inv.completed_at,
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        if (b.total_score !== a.total_score) return b.total_score - a.total_score;
        return a.hints_used - b.hints_used;
      })
      .slice(0, 10);

    return res.status(200).json({ leaderboard: entries });
  } catch (err) {
    return next(err);
  }
});

router.patch('/leaderboard-opt-in', async (req, res, next) => {
  try {
    const { opt_in, public_alias } = req.body ?? {};
    const supabase = getSupabaseAdmin();
    const cleanAlias =
      typeof public_alias === 'string' && public_alias.trim().length > 0
        ? public_alias.trim().slice(0, 28)
        : null;

    const { data, error } = await supabase
      .from('profiles')
      .update({
        leaderboard_opt_in: Boolean(opt_in),
        ...(cleanAlias ? { public_alias: cleanAlias } : {}),
      })
      .eq('id', req.user.id)
      .select('leaderboard_opt_in, public_alias')
      .single();

    if (error) throw error;
    return res.status(200).json(data);
  } catch (err) {
    return next(err);
  }
});

export default router;
