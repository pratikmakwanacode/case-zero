import { getSupabaseAdmin } from '../config/supabase.js';

function hasThreeDayStreak(isoTimestamps = []) {
  const days = new Set(
    isoTimestamps
      .map((ts) => (typeof ts === 'string' ? ts.slice(0, 10) : null))
      .filter(Boolean),
  );

  if (days.size < 3) return false;

  const sortedMs = [...days]
    .map((d) => Date.parse(`${d}T00:00:00.000Z`))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);

  let streak = 1;
  for (let i = 1; i < sortedMs.length; i++) {
    const diffDays = Math.round((sortedMs[i] - sortedMs[i - 1]) / 86_400_000);
    if (diffDays === 1) {
      streak += 1;
      if (streak >= 3) return true;
    } else if (diffDays > 1) {
      streak = 1;
    }
  }
  return false;
}

export async function evaluateAndUnlockAchievements(
  userId,
  investigationId,
  { missedEvidenceIds = [] } = {},
) {
  const supabase = getSupabaseAdmin();

  const [defsRes, existingRes, completedInvsRes, hintsRes, connectionsRes, allActivityRes] =
    await Promise.all([
      supabase.from('achievements').select('id, code, title, description, icon, category'),
      supabase.from('user_achievements').select('achievement_id').eq('user_id', userId),
      supabase
        .from('investigations')
        .select('id, case_id, completed_at, cases(category)')
        .eq('user_id', userId)
        .in('status', ['submitted', 'completed']),
      supabase
        .from('mentor_interactions')
        .select('hint_level')
        .eq('investigation_id', investigationId),
      supabase
        .from('clue_connections')
        .select('id')
        .eq('investigation_id', investigationId),
      supabase
        .from('investigations')
        .select('started_at, completed_at')
        .eq('user_id', userId),
    ]);

  if (defsRes.error) return [];

  const definitions = defsRes.data ?? [];
  const defByCode = new Map(definitions.map((d) => [d.code, d]));
  const alreadyUnlocked = new Set((existingRes.data ?? []).map((r) => r.achievement_id));

  const completedInvs = completedInvsRes.data ?? [];
  const distinctCategories = new Set(
    completedInvs.map((inv) => inv.cases?.category).filter(Boolean),
  );
  const maxHintLevel = (hintsRes.data ?? []).reduce(
    (max, row) => Math.max(max, Number(row.hint_level) || 0),
    0,
  );
  const connectionCount = (connectionsRes.data ?? []).length;

  const activityTimestamps = [];
  for (const row of allActivityRes.data ?? []) {
    if (row.started_at) activityTimestamps.push(row.started_at);
    if (row.completed_at) activityTimestamps.push(row.completed_at);
  }

  const qualifyingCodes = [];
  if (completedInvs.length >= 1) qualifyingCodes.push('FIRST_CASE');
  if (Array.isArray(missedEvidenceIds) && missedEvidenceIds.length === 0) {
    qualifyingCodes.push('EVIDENCE_HUNTER');
  }
  if (maxHintLevel === 0) qualifyingCodes.push('NO_HINT_SOLVER');
  if (connectionCount >= 3) qualifyingCodes.push('CLUE_CONNECTOR');
  if (distinctCategories.size >= 2) qualifyingCodes.push('MULTI_CATEGORY');
  if (hasThreeDayStreak(activityTimestamps)) qualifyingCodes.push('CONSISTENT_STREAK');

  const toInsert = [];
  const newlyUnlocked = [];
  const nowIso = new Date().toISOString();

  for (const code of qualifyingCodes) {
    const def = defByCode.get(code);
    if (!def || alreadyUnlocked.has(def.id)) continue;
    toInsert.push({
      user_id: userId,
      achievement_id: def.id,
      unlocked_at: nowIso,
    });
    newlyUnlocked.push({ ...def, unlocked_at: nowIso });
  }

  if (toInsert.length > 0) {
    await supabase
      .from('user_achievements')
      .upsert(toInsert, { onConflict: 'user_id,achievement_id', ignoreDuplicates: true });
  }

  return newlyUnlocked;
}

export async function getUserAchievements(userId) {
  const supabase = getSupabaseAdmin();

  const [defsRes, unlockedRes] = await Promise.all([
    supabase.from('achievements').select('id, code, title, description, icon, category'),
    supabase
      .from('user_achievements')
      .select('achievement_id, unlocked_at')
      .eq('user_id', userId),
  ]);

  if (defsRes.error) return [];

  const unlockedMap = new Map(
    (unlockedRes.data ?? []).map((u) => [u.achievement_id, u.unlocked_at]),
  );

  return (defsRes.data ?? []).map((def) => ({
    ...def,
    unlocked: unlockedMap.has(def.id),
    unlocked_at: unlockedMap.get(def.id) ?? null,
  }));
}
