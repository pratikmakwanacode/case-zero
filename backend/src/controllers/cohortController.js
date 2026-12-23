import crypto from 'node:crypto';
import { getSupabaseAdmin } from '../config/supabase.js';
import { TARGET_SKILLS } from '../services/skillService.js';
import { createHttpError, isValidUuid } from '../utils/validation.js';

function generateJoinCode() {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CZ-${token}`;
}

function extractCriterionScore(criterionScores, candidateKeys) {
  if (!criterionScores || typeof criterionScores !== 'object') return null;
  for (const key of candidateKeys) {
    const entry = criterionScores[key];
    if (entry !== undefined && entry !== null) {
      const val = typeof entry === 'object' ? Number(entry.score) : Number(entry);
      if (Number.isFinite(val)) return val;
    }
  }
  return null;
}

export async function listEducatorCohorts(req, res, next) {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('cohorts')
      .select('id, name, educator_id, join_code, created_at')
      .eq('educator_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === 'PGRST205') {
        return res.status(200).json({ cohorts: [] });
      }
      throw error;
    }

    return res.status(200).json({ cohorts: data ?? [] });
  } catch (err) {
    return next(err);
  }
}

export async function createCohort(req, res, next) {
  try {
    const { name } = req.body ?? {};
    const cleanName = typeof name === 'string' ? name.trim() : '';

    if (cleanName.length < 3 || cleanName.length > 80) {
      throw createHttpError(
        400,
        'INVALID_COHORT_NAME',
        'Cohort name must be between 3 and 80 characters.',
      );
    }

    const supabase = getSupabaseAdmin();
    const joinCode = generateJoinCode();

    const { data, error } = await supabase
      .from('cohorts')
      .insert({
        name: cleanName,
        educator_id: req.user.id,
        join_code: joinCode,
      })
      .select('id, name, educator_id, join_code, created_at')
      .single();

    if (error) {
      if (error.code === 'PGRST205') {
        throw createHttpError(
          503,
          'COHORTS_TABLE_MISSING',
          'Cohorts table is not initialized yet. Run database/migrations/004_cohorts.sql in Supabase.',
        );
      }
      throw error;
    }

    return res.status(201).json({ cohort: data });
  } catch (err) {
    return next(err);
  }
}

export async function joinCohortByCode(req, res, next) {
  try {
    const { join_code } = req.body ?? {};
    const cleanCode = typeof join_code === 'string' ? join_code.trim().toUpperCase() : '';

    if (!cleanCode) {
      throw createHttpError(400, 'INVALID_JOIN_CODE', 'A cohort join code is required.');
    }

    const supabase = getSupabaseAdmin();
    const { data: cohort, error: cohortError } = await supabase
      .from('cohorts')
      .select('id, name, join_code')
      .eq('join_code', cleanCode)
      .maybeSingle();

    if (cohortError) throw cohortError;
    if (!cohort) {
      throw createHttpError(404, 'COHORT_NOT_FOUND', 'No cohort found with that join code.');
    }

    const { error: joinError } = await supabase
      .from('cohort_members')
      .upsert(
        { cohort_id: cohort.id, user_id: req.user.id },
        { onConflict: 'cohort_id,user_id' },
      );

    if (joinError) throw joinError;

    return res.status(200).json({ joined: true, cohort });
  } catch (err) {
    return next(err);
  }
}

export async function getCohortAnalytics(req, res, next) {
  try {
    const cohortId = req.params.id;
    if (!isValidUuid(cohortId)) {
      throw createHttpError(404, 'COHORT_NOT_FOUND', 'Cohort not found');
    }

    const supabase = getSupabaseAdmin();

    const { data: cohort, error: cohortError } = await supabase
      .from('cohorts')
      .select('id, name, educator_id, join_code, created_at')
      .eq('id', cohortId)
      .maybeSingle();

    if (cohortError) throw cohortError;
    if (!cohort) {
      throw createHttpError(404, 'COHORT_NOT_FOUND', 'Cohort not found');
    }

    if (cohort.educator_id !== req.user.id) {
      throw createHttpError(403, 'FORBIDDEN', 'You do not have access to this cohort');
    }

    const [membersRes, casesRes] = await Promise.all([
      supabase
        .from('cohort_members')
        .select('user_id, joined_at')
        .eq('cohort_id', cohortId),
      supabase
        .from('cases')
        .select('id, title, category, difficulty')
        .eq('status', 'published')
        .order('created_at', { ascending: true }),
    ]);

    if (membersRes.error) throw membersRes.error;
    if (casesRes.error) throw casesRes.error;

    const members = membersRes.data ?? [];
    const memberIds = members.map((m) => m.user_id);
    const publishedCases = casesRes.data ?? [];

    if (memberIds.length === 0) {
      return res.status(200).json({
        cohort,
        member_count: 0,
        case_completion: publishedCases.map((c) => ({
          case_id: c.id,
          title: c.title,
          category: c.category,
          completed_count: 0,
          completion_rate: 0,
        })),
        dimension_averages: [
          { dimension: 'Conclusion Quality', weight: 30, average_score: 0 },
          { dimension: 'Evidence Usage', weight: 30, average_score: 0 },
          { dimension: 'Logical Reasoning', weight: 25, average_score: 0 },
          { dimension: 'Explanation Quality', weight: 15, average_score: 0 },
        ],
        skill_averages: TARGET_SKILLS.map((skill_name) => ({
          skill_name,
          average_score: 0,
          sample_count: 0,
        })),
        common_missed_evidence: [],
        students: [],
      });
    }

    const [profilesRes, invRes, skillRes, evidenceRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, display_name, investigator_rank')
        .in('id', memberIds),
      supabase
        .from('investigations')
        .select(
          `
            id,
            user_id,
            case_id,
            status,
            submissions (
              id,
              selected_evidence_ids,
              evaluations ( total_score, criterion_scores )
            )
          `,
        )
        .in('user_id', memberIds)
        .in('status', ['submitted', 'completed']),
      supabase
        .from('skill_scores')
        .select('user_id, skill_name, score')
        .in('user_id', memberIds),
      supabase
        .from('evidence')
        .select('id, case_id, title, display_order'),
    ]);

    if (profilesRes.error) throw profilesRes.error;
    if (invRes.error) throw invRes.error;
    if (skillRes.error) throw skillRes.error;
    if (evidenceRes.error) throw evidenceRes.error;

    const profileMap = new Map((profilesRes.data ?? []).map((p) => [p.id, p]));
    const completedInvs = invRes.data ?? [];

    // 1. Completion rate per case
    const completedByCase = new Map();
    for (const inv of completedInvs) {
      const set = completedByCase.get(inv.case_id) ?? new Set();
      set.add(inv.user_id);
      completedByCase.set(inv.case_id, set);
    }

    const caseCompletion = publishedCases.map((c) => {
      const count = (completedByCase.get(c.id) ?? new Set()).size;
      return {
        case_id: c.id,
        title: c.title,
        category: c.category,
        completed_count: count,
        completion_rate: Math.round((count / memberIds.length) * 100),
      };
    });

    // 2. 4-Dimension rubric averages + student summaries + missed evidence (without reading case_rubrics)
    const dimBuckets = {
      conclusion: [],
      evidence: [],
      reasoning: [],
      explanation: [],
    };
    const studentStatsMap = new Map();
    const evidenceByCase = new Map();
    for (const ev of evidenceRes.data ?? []) {
      const list = evidenceByCase.get(ev.case_id) ?? [];
      list.push(ev);
      evidenceByCase.set(ev.case_id, list);
    }
    const missedCounts = new Map();

    for (const inv of completedInvs) {
      const sub = Array.isArray(inv.submissions) ? inv.submissions[0] : inv.submissions;
      const evl = sub
        ? Array.isArray(sub.evaluations)
          ? sub.evaluations[0]
          : sub.evaluations
        : null;

      if (evl) {
        const scores = evl.criterion_scores ?? {};
        const cScore = extractCriterionScore(scores, ['verdict_accuracy', 'conclusion_quality']);
        const eScore = extractCriterionScore(scores, ['evidence_synthesis', 'evidence_usage']);
        const rScore = extractCriterionScore(scores, [
          'logical_exclusion',
          'verification_protocol',
          'logical_reasoning',
        ]);
        const xScore = extractCriterionScore(scores, ['explanation_quality']) ?? Number(evl.total_score);

        if (cScore !== null) dimBuckets.conclusion.push(cScore);
        if (eScore !== null) dimBuckets.evidence.push(eScore);
        if (rScore !== null) dimBuckets.reasoning.push(rScore);
        if (Number.isFinite(xScore)) dimBuckets.explanation.push(xScore);

        const st = studentStatsMap.get(inv.user_id) ?? { completed: 0, scores: [] };
        st.completed += 1;
        st.scores.push(Number(evl.total_score) || 0);
        studentStatsMap.set(inv.user_id, st);
      }

      if (sub) {
        const selected = new Set(Array.isArray(sub.selected_evidence_ids) ? sub.selected_evidence_ids : []);
        const caseEvList = evidenceByCase.get(inv.case_id) ?? [];
        for (const evItem of caseEvList) {
          if (!selected.has(evItem.id)) {
            const current = missedCounts.get(evItem.id) ?? {
              evidence_id: evItem.id,
              title: evItem.title,
              missed_count: 0,
            };
            current.missed_count += 1;
            missedCounts.set(evItem.id, current);
          }
        }
      }
    }

    const avg = (arr) =>
      arr.length > 0 ? Math.round(arr.reduce((s, v) => s + v, 0) / arr.length) : 0;

    const dimensionAverages = [
      { dimension: 'Conclusion Quality', weight: 30, average_score: avg(dimBuckets.conclusion) },
      { dimension: 'Evidence Usage', weight: 30, average_score: avg(dimBuckets.evidence) },
      { dimension: 'Logical Reasoning', weight: 25, average_score: avg(dimBuckets.reasoning) },
      { dimension: 'Explanation Quality', weight: 15, average_score: avg(dimBuckets.explanation) },
    ];

    // 3. Class-wide 7-skill averages
    const skillBuckets = new Map(TARGET_SKILLS.map((s) => [s, []]));
    for (const row of skillRes.data ?? []) {
      if (skillBuckets.has(row.skill_name)) {
        skillBuckets.get(row.skill_name).push(Number(row.score) || 0);
      }
    }

    const skillAverages = TARGET_SKILLS.map((skillName) => {
      const vals = skillBuckets.get(skillName) ?? [];
      return {
        skill_name: skillName,
        average_score: avg(vals),
        sample_count: vals.length,
      };
    });

    const commonMissedEvidence = [...missedCounts.values()]
      .sort((a, b) => b.missed_count - a.missed_count)
      .slice(0, 5);

    const students = memberIds.map((uid) => {
      const profile = profileMap.get(uid);
      const st = studentStatsMap.get(uid) ?? { completed: 0, scores: [] };
      return {
        user_id: uid,
        display_name: profile?.display_name ?? 'Analyst',
        investigator_rank: profile?.investigator_rank ?? 'Junior Analyst',
        cases_completed: st.completed,
        average_score: avg(st.scores),
      };
    });

    return res.status(200).json({
      cohort,
      member_count: memberIds.length,
      case_completion: caseCompletion,
      dimension_averages: dimensionAverages,
      skill_averages: skillAverages,
      common_missed_evidence: commonMissedEvidence,
      students,
    });
  } catch (err) {
    return next(err);
  }
}
