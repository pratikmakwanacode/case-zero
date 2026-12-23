import { getSupabaseAdmin } from '../config/supabase.js';
import { TARGET_SKILLS, getSkillsForCase } from './skillService.js';

const DIFFICULTY_RANK = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
};

export function determineSuggestedDifficulty(averageScore) {
  const avg = Number(averageScore) || 0;
  if (avg > 80) return 'Advanced';
  if (avg >= 60) return 'Intermediate';
  return 'Beginner';
}

export async function getRecommendedCaseForUser(userId) {
  const supabase = getSupabaseAdmin();

  const [skillsRes, completedRes, casesRes] = await Promise.all([
    supabase.from('skill_scores').select('skill_name, score, evidence_count').eq('user_id', userId),
    supabase
      .from('investigations')
      .select('case_id, status')
      .eq('user_id', userId)
      .in('status', ['submitted', 'completed']),
    supabase
      .from('cases')
      .select('id, title, category, difficulty, briefing, objective, status, created_at')
      .eq('status', 'published')
      .order('created_at', { ascending: true }),
  ]);

  if (skillsRes.error) throw skillsRes.error;
  if (completedRes.error) throw completedRes.error;
  if (casesRes.error) throw casesRes.error;

  const skillMap = new Map((skillsRes.data ?? []).map((row) => [row.skill_name, Number(row.score) || 0]));

  // Find lowest practice indicator across the 7 target skills
  let lowestSkill = TARGET_SKILLS[0];
  let lowestScore = Infinity;
  let totalScoreSum = 0;
  let practicedCount = 0;

  for (const skill of TARGET_SKILLS) {
    const hasRow = skillMap.has(skill);
    const val = hasRow ? skillMap.get(skill) : 0;
    if (hasRow) {
      totalScoreSum += val;
      practicedCount += 1;
    }
    if (val < lowestScore) {
      lowestScore = val;
      lowestSkill = skill;
    }
  }

  const averageScore = practicedCount > 0 ? totalScoreSum / practicedCount : 0;
  const suggestedDifficulty = determineSuggestedDifficulty(averageScore);

  const completedCaseIds = new Set((completedRes.data ?? []).map((row) => row.case_id));
  const publishedCases = casesRes.data ?? [];
  const uncompletedCases = publishedCases.filter((c) => !completedCaseIds.has(c.id));

  if (uncompletedCases.length === 0) {
    return {
      recommended_case: null,
      lowest_skill: lowestSkill,
      lowest_skill_score: Math.round(lowestScore === Infinity ? 0 : lowestScore),
      suggested_difficulty: suggestedDifficulty,
      all_cases_completed: publishedCases.length > 0,
      reason:
        publishedCases.length > 0
          ? 'You have completed all currently published cases. Check Analytics or revisit a case.'
          : 'No published cases are available yet.',
    };
  }

  const targetDiffRank = DIFFICULTY_RANK[suggestedDifficulty] ?? 1;

  // Rank uncompleted cases by skill match first, then closest difficulty
  const scoredCandidates = uncompletedCases.map((c) => {
    const caseSkills = getSkillsForCase(c.category);
    const targetsLowestSkill = caseSkills.includes(lowestSkill);
    const diffDistance = Math.abs((DIFFICULTY_RANK[c.difficulty] ?? 1) - targetDiffRank);

    const priorityScore = (targetsLowestSkill ? 100 : 0) - diffDistance * 10;
    return { caseRow: c, targetsLowestSkill, diffDistance, priorityScore };
  });

  scoredCandidates.sort((a, b) => b.priorityScore - a.priorityScore);
  const best = scoredCandidates[0];

  const reason = best.targetsLowestSkill
    ? `Targets your lowest practice indicator (${lowestSkill}) at ${suggestedDifficulty} difficulty.`
    : `Matches your current ${suggestedDifficulty} difficulty tier while broadening your case portfolio.`;

  return {
    recommended_case: best.caseRow,
    lowest_skill: lowestSkill,
    lowest_skill_score: Math.round(lowestScore === Infinity ? 0 : lowestScore),
    suggested_difficulty: suggestedDifficulty,
    all_cases_completed: false,
    reason,
  };
}
