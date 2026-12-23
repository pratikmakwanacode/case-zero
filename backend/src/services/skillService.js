import { getSupabaseAdmin } from '../config/supabase.js';

export const TARGET_SKILLS = [
  'Critical Thinking',
  'Logical Reasoning',
  'Observation',
  'Problem Solving',
  'Decision Making',
  'Scientific Thinking',
  'Digital Literacy',
];

// Maps rubric criterion keys to the 7 target skill dimensions
const CRITERION_SKILL_MAP = {
  verdict_accuracy: ['Critical Thinking', 'Decision Making', 'Problem Solving'],
  evidence_synthesis: ['Observation', 'Critical Thinking'],
  logical_exclusion: ['Logical Reasoning', 'Problem Solving'],
  verification_protocol: ['Digital Literacy', 'Decision Making'],
};

// Maps case categories to their primary domain skill
const CATEGORY_SKILL_MAP = {
  'Logical Mystery': ['Logical Reasoning', 'Observation'],
  'Scientific Mystery': ['Scientific Thinking', 'Critical Thinking'],
  'Digital Literacy': ['Digital Literacy', 'Decision Making'],
};

export function getSkillsForCase(category, criterionKeys = []) {
  const matched = new Set();

  for (const key of criterionKeys) {
    const mapped = CRITERION_SKILL_MAP[key];
    if (mapped) {
      mapped.forEach((skill) => matched.add(skill));
    }
  }

  const categorySkills = CATEGORY_SKILL_MAP[category];
  if (categorySkills) {
    categorySkills.forEach((skill) => matched.add(skill));
  }

  if (matched.size === 0) {
    matched.add('Critical Thinking');
    matched.add('Problem Solving');
  }

  return [...matched];
}

export function calculateInvestigatorRank(completedCount, averageScore) {
  if (completedCount >= 3 && averageScore >= 85) {
    return 'Lead Strategist';
  }
  if (completedCount >= 2 && averageScore >= 75) {
    return 'Senior Analyst';
  }
  if (completedCount >= 1 && averageScore >= 55) {
    return 'Field Investigator';
  }
  return 'Junior Analyst';
}

function clampScore(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, num));
}

/**
 * Recalculates rolling practice indicators for each skill exercised by a completed case,
 * upserts them into `skill_scores`, and updates the user's investigator rank in `profiles`.
 */
export async function updateSkillsForCompletion({
  userId,
  caseCategory,
  criterionScores = {},
  totalScore = 0,
}) {
  const supabase = getSupabaseAdmin();
  const safeTotal = clampScore(totalScore);
  const criterionKeys = Object.keys(criterionScores ?? {});

  // Build list of score samples per target skill
  const samplesBySkill = new Map();
  const addSample = (skill, scoreValue) => {
    if (!TARGET_SKILLS.includes(skill)) return;
    const list = samplesBySkill.get(skill) ?? [];
    list.push(clampScore(scoreValue));
    samplesBySkill.set(skill, list);
  };

  for (const [criterion, rawScore] of Object.entries(criterionScores ?? {})) {
    const scoreValue =
      typeof rawScore === 'object' && rawScore !== null ? rawScore.score : rawScore;
    const mappedSkills = CRITERION_SKILL_MAP[criterion] ?? ['Critical Thinking'];
    for (const skill of mappedSkills) {
      addSample(skill, scoreValue);
    }
  }

  const categorySkills = CATEGORY_SKILL_MAP[caseCategory] ?? [];
  for (const skill of categorySkills) {
    addSample(skill, safeTotal);
  }

  if (samplesBySkill.size === 0) {
    addSample('Critical Thinking', safeTotal);
    addSample('Problem Solving', safeTotal);
  }

  // Fetch existing skill rows for rolling average calculation
  const { data: existingRows, error: fetchError } = await supabase
    .from('skill_scores')
    .select('skill_name, score, evidence_count')
    .eq('user_id', userId);

  if (fetchError) throw fetchError;

  const existingMap = new Map((existingRows ?? []).map((row) => [row.skill_name, row]));
  const nowIso = new Date().toISOString();
  const upserts = [];

  for (const [skillName, samples] of samplesBySkill.entries()) {
    const sampleAvg = samples.reduce((sum, val) => sum + val, 0) / samples.length;
    const existing = existingMap.get(skillName);
    const prevCount = Number(existing?.evidence_count) || 0;
    const prevScore = Number(existing?.score) || 0;

    const nextCount = prevCount + 1;
    const nextScore = Math.round(((prevScore * prevCount + sampleAvg) / nextCount) * 100) / 100;

    upserts.push({
      user_id: userId,
      skill_name: skillName,
      score: clampScore(nextScore),
      evidence_count: nextCount,
      updated_at: nowIso,
    });
  }

  const { error: upsertError } = await supabase
    .from('skill_scores')
    .upsert(upserts, { onConflict: 'user_id,skill_name' });

  if (upsertError) throw upsertError;

  // Update investigator rank based on total completed cases and mean evaluation score
  const { data: evalRows } = await supabase
    .from('evaluations')
    .select('total_score, submissions!inner(investigation_id, investigations!inner(user_id))')
    .eq('submissions.investigations.user_id', userId);

  const completedScores = (evalRows ?? []).map((row) => clampScore(row.total_score));
  const completedCount = completedScores.length;
  const averageScore =
    completedCount > 0
      ? completedScores.reduce((sum, val) => sum + val, 0) / completedCount
      : safeTotal;

  const nextRank = calculateInvestigatorRank(completedCount, averageScore);

  await supabase
    .from('profiles')
    .update({ investigator_rank: nextRank })
    .eq('id', userId);

  return {
    skillsPracticed: [...samplesBySkill.keys()],
    updatedSkills: upserts,
    investigatorRank: nextRank,
    criterionKeys,
  };
}

/**
 * Returns the 7 skill indicators, completed case history, and current investigator rank.
 */
export async function getUserAnalytics(userId) {
  const supabase = getSupabaseAdmin();

  const [profileRes, skillRes, completedRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('display_name, investigator_rank')
      .eq('id', userId)
      .maybeSingle(),
    supabase
      .from('skill_scores')
      .select('skill_name, score, evidence_count, updated_at')
      .eq('user_id', userId),
    supabase
      .from('investigations')
      .select(
        `
          id,
          case_id,
          status,
          started_at,
          completed_at,
          cases ( id, title, category, difficulty ),
          submissions (
            id,
            submitted_at,
            evaluations ( total_score, criterion_scores, created_at )
          )
        `,
      )
      .eq('user_id', userId)
      .in('status', ['submitted', 'completed'])
      .order('completed_at', { ascending: false, nullsFirst: false }),
  ]);

  if (profileRes.error) throw profileRes.error;
  if (skillRes.error) throw skillRes.error;
  if (completedRes.error) throw completedRes.error;

  const skillMap = new Map((skillRes.data ?? []).map((row) => [row.skill_name, row]));

  const skills = TARGET_SKILLS.map((skillName) => {
    const existing = skillMap.get(skillName);
    return {
      skill_name: skillName,
      score: existing ? Math.round(Number(existing.score)) : 0,
      evidence_count: existing ? Number(existing.evidence_count) : 0,
      updated_at: existing?.updated_at ?? null,
    };
  });

  const history = (completedRes.data ?? []).map((inv) => {
    const submission = Array.isArray(inv.submissions) ? inv.submissions[0] : inv.submissions;
    const evaluation = submission
      ? Array.isArray(submission.evaluations)
        ? submission.evaluations[0]
        : submission.evaluations
      : null;

    const category = inv.cases?.category ?? 'General';
    const scoresObj = evaluation?.criterion_scores ?? {};
    const criterionKeys = Object.keys(scoresObj);

    const pickCriterion = (keys) => {
      for (const k of keys) {
        const entry = scoresObj[k];
        if (entry !== undefined && entry !== null) {
          const val = typeof entry === 'object' ? Number(entry.score) : Number(entry);
          if (Number.isFinite(val)) return Math.round(val);
        }
      }
      return null;
    };

    const totalVal = evaluation ? Math.round(Number(evaluation.total_score)) : null;

    return {
      investigation_id: inv.id,
      case_id: inv.case_id,
      title: inv.cases?.title ?? 'Untitled Case',
      category,
      difficulty: inv.cases?.difficulty ?? 'Standard',
      completed_at: inv.completed_at ?? submission?.submitted_at ?? inv.started_at,
      total_score: totalVal,
      evidence_score: pickCriterion(['evidence_synthesis', 'evidence_usage']) ?? totalVal,
      reasoning_score:
        pickCriterion(['logical_exclusion', 'verification_protocol', 'logical_reasoning']) ??
        totalVal,
      skills_practiced: getSkillsForCase(category, criterionKeys),
    };
  });

  const scoredHistory = history.filter((item) => item.total_score !== null);
  const averageScore =
    scoredHistory.length > 0
      ? Math.round(
          scoredHistory.reduce((sum, item) => sum + item.total_score, 0) / scoredHistory.length,
        )
      : 0;

  const computedRank = calculateInvestigatorRank(history.length, averageScore);
  const investigatorRank = profileRes.data?.investigator_rank ?? computedRank;

  return {
    investigator_rank: investigatorRank,
    cases_completed: history.length,
    average_score: averageScore,
    skills,
    history,
  };
}

/**
 * Computes privacy-safe, user-scoped investigation funnel habits (zero PII).
 */
export async function getUserFunnelStats(userId) {
  const supabase = getSupabaseAdmin();

  const { data: completedInvs, error: invError } = await supabase
    .from('investigations')
    .select('id')
    .eq('user_id', userId)
    .in('status', ['submitted', 'completed']);

  if (invError) throw invError;

  const completedIds = (completedInvs ?? []).map((row) => row.id);
  if (completedIds.length === 0) {
    return {
      completed_cases: 0,
      avg_evidence_viewed: 0,
      avg_clue_connections: 0,
      independent_solve_rate: 0,
      hints_used_rate: 0,
    };
  }

  const [eventsRes, connectionsRes, mentorRes] = await Promise.all([
    supabase
      .from('investigation_events')
      .select('investigation_id, event_type, payload')
      .in('investigation_id', completedIds)
      .eq('event_type', 'evidence_viewed'),
    supabase
      .from('clue_connections')
      .select('investigation_id')
      .in('investigation_id', completedIds),
    supabase
      .from('mentor_interactions')
      .select('investigation_id, hint_level')
      .in('investigation_id', completedIds),
  ]);

  if (eventsRes.error) throw eventsRes.error;
  if (connectionsRes.error) throw connectionsRes.error;
  if (mentorRes.error) throw mentorRes.error;

  const viewedByInv = new Map();
  for (const ev of eventsRes.data ?? []) {
    const set = viewedByInv.get(ev.investigation_id) ?? new Set();
    const evId = ev.payload?.evidence_id ?? ev.payload?.evidenceId;
    if (evId) set.add(evId);
    viewedByInv.set(ev.investigation_id, set);
  }

  const totalViewed = completedIds.reduce(
    (sum, id) => sum + (viewedByInv.get(id)?.size ?? 0),
    0,
  );

  const totalConnections = (connectionsRes.data ?? []).length;

  const maxHintByInv = new Map();
  for (const m of mentorRes.data ?? []) {
    const prev = maxHintByInv.get(m.investigation_id) ?? 0;
    const lvl = Number(m.hint_level) || 0;
    if (lvl > prev) maxHintByInv.set(m.investigation_id, lvl);
  }

  let noHintCount = 0;
  for (const id of completedIds) {
    if ((maxHintByInv.get(id) ?? 0) === 0) noHintCount += 1;
  }

  const independentSolveRate = Math.round((noHintCount / completedIds.length) * 100);

  return {
    completed_cases: completedIds.length,
    avg_evidence_viewed: Math.round((totalViewed / completedIds.length) * 10) / 10,
    avg_clue_connections: Math.round((totalConnections / completedIds.length) * 10) / 10,
    independent_solve_rate: independentSolveRate,
    hints_used_rate: 100 - independentSolveRate,
  };
}

/**
 * Computes anonymous aggregate benchmarks for a case strictly when
 * completed_count >= 5 (zero PII or individual user IDs).
 */
export async function getCaseBenchmarks(caseId) {
  const supabase = getSupabaseAdmin();

  const { data: completedInvs, error: invError } = await supabase
    .from('investigations')
    .select('id')
    .eq('case_id', caseId)
    .in('status', ['submitted', 'completed']);

  if (invError) throw invError;

  const invIds = (completedInvs ?? []).map((row) => row.id);
  const completedCount = invIds.length;

  if (completedCount < 5) {
    return {
      ready: false,
      completed_count: completedCount,
    };
  }

  const [subsRes, connsRes, mentorRes] = await Promise.all([
    supabase
      .from('submissions')
      .select('id, selected_evidence_ids, evaluations(total_score)')
      .in('investigation_id', invIds),
    supabase.from('clue_connections').select('investigation_id').in('investigation_id', invIds),
    supabase
      .from('mentor_interactions')
      .select('investigation_id, hint_level')
      .in('investigation_id', invIds),
  ]);

  if (subsRes.error) throw subsRes.error;
  if (connsRes.error) throw connsRes.error;
  if (mentorRes.error) throw mentorRes.error;

  const subs = subsRes.data ?? [];
  const scores = [];
  let totalEvidenceSelected = 0;

  for (const s of subs) {
    const evl = Array.isArray(s.evaluations) ? s.evaluations[0] : s.evaluations;
    if (evl && Number.isFinite(Number(evl.total_score))) {
      scores.push(Number(evl.total_score));
    }
    if (Array.isArray(s.selected_evidence_ids)) {
      totalEvidenceSelected += s.selected_evidence_ids.length;
    }
  }

  const avgTotalScore =
    scores.length > 0
      ? Math.round((scores.reduce((sum, v) => sum + v, 0) / scores.length) * 10) / 10
      : 0;

  const avgEvidenceCount =
    subs.length > 0 ? Math.round((totalEvidenceSelected / subs.length) * 10) / 10 : 0;

  const avgClueConnections =
    Math.round(((connsRes.data ?? []).length / completedCount) * 10) / 10;

  const maxHintByInv = new Map();
  for (const m of mentorRes.data ?? []) {
    const prev = maxHintByInv.get(m.investigation_id) ?? 0;
    const lvl = Number(m.hint_level) || 0;
    if (lvl > prev) maxHintByInv.set(m.investigation_id, lvl);
  }

  let noHintCount = 0;
  for (const id of invIds) {
    if ((maxHintByInv.get(id) ?? 0) === 0) noHintCount += 1;
  }

  return {
    ready: true,
    completed_count: completedCount,
    avg_total_score: avgTotalScore,
    avg_evidence_count: avgEvidenceCount,
    avg_clue_connections: avgClueConnections,
    pct_solved_without_hints: Math.round((noHintCount / completedCount) * 100),
  };
}
