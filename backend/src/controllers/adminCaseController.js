import { getSupabaseAdmin } from '../config/supabase.js';
import { generateDraftCaseFromTopic } from '../services/caseGeneratorService.js';
import { createHttpError, isValidUuid } from '../utils/validation.js';

const VALID_DIFFICULTIES = new Set(['Beginner', 'Intermediate', 'Advanced']);
const VALID_EVIDENCE_TYPES = new Set([
  'document',
  'log',
  'email',
  'report',
  'record',
  'transcript',
  'data',
  'image',
  'timeline',
]);

async function ensureCaseExists(supabase, caseId) {
  if (!isValidUuid(caseId)) {
    throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
  }

  const { data: caseRow, error } = await supabase
    .from('cases')
    .select('id, title, category, difficulty, briefing, objective, status, created_at')
    .eq('id', caseId)
    .maybeSingle();

  if (error) throw error;
  if (!caseRow) {
    throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
  }

  return caseRow;
}

export async function createDraftCase(req, res, next) {
  try {
    const { title, category, difficulty, briefing, objective } = req.body ?? {};

    const cleanTitle = typeof title === 'string' ? title.trim() : '';
    const cleanCategory = typeof category === 'string' ? category.trim() : '';
    const cleanDifficulty = typeof difficulty === 'string' ? difficulty.trim() : 'Beginner';
    const cleanBriefing = typeof briefing === 'string' ? briefing.trim() : '';
    const cleanObjective = typeof objective === 'string' ? objective.trim() : '';

    if (cleanTitle.length < 3) {
      throw createHttpError(400, 'INVALID_TITLE', 'Case title must be at least 3 characters.');
    }
    if (!cleanCategory) {
      throw createHttpError(400, 'INVALID_CATEGORY', 'Case category is required.');
    }
    if (!VALID_DIFFICULTIES.has(cleanDifficulty)) {
      throw createHttpError(
        400,
        'INVALID_DIFFICULTY',
        'Difficulty must be Beginner, Intermediate, or Advanced.',
      );
    }
    if (cleanBriefing.length < 20) {
      throw createHttpError(
        400,
        'INVALID_BRIEFING',
        'Case briefing must be at least 20 characters.',
      );
    }
    if (cleanObjective.length < 10) {
      throw createHttpError(
        400,
        'INVALID_OBJECTIVE',
        'Case objective must be at least 10 characters.',
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('cases')
      .insert({
        title: cleanTitle,
        category: cleanCategory,
        difficulty: cleanDifficulty,
        briefing: cleanBriefing,
        objective: cleanObjective,
        status: 'draft',
      })
      .select('id, title, category, difficulty, briefing, objective, status, created_at')
      .single();

    if (error) throw error;

    return res.status(201).json({ case: data });
  } catch (err) {
    return next(err);
  }
}

export async function saveCaseEvidence(req, res, next) {
  try {
    const { caseId } = req.params;
    const { items } = req.body ?? {};

    if (!Array.isArray(items) || items.length === 0) {
      throw createHttpError(400, 'INVALID_EVIDENCE', 'Provide a non-empty evidence items array.');
    }

    const normalizedItems = items.map((item, idx) => {
      const title = typeof item?.title === 'string' ? item.title.trim() : '';
      const evidenceType =
        typeof item?.evidence_type === 'string' ? item.evidence_type.trim().toLowerCase() : 'document';
      const content = typeof item?.content === 'string' ? item.content.trim() : '';
      const displayOrder = Number.isInteger(item?.display_order) ? item.display_order : idx + 1;

      if (title.length < 2) {
        throw createHttpError(
          400,
          'INVALID_EVIDENCE_ITEM',
          `Evidence item #${idx + 1} must have a title.`,
        );
      }
      if (!VALID_EVIDENCE_TYPES.has(evidenceType)) {
        throw createHttpError(
          400,
          'INVALID_EVIDENCE_TYPE',
          `Invalid evidence_type "${evidenceType}" on item #${idx + 1}.`,
        );
      }
      if (content.length < 5) {
        throw createHttpError(
          400,
          'INVALID_EVIDENCE_CONTENT',
          `Evidence item #${idx + 1} must have content.`,
        );
      }

      return {
        case_id: caseId,
        title,
        evidence_type: evidenceType,
        content,
        display_order: displayOrder,
      };
    });

    const supabase = getSupabaseAdmin();
    await ensureCaseExists(supabase, caseId);

    // Replace existing draft evidence cleanly so reordering and edits stay exact
    const { error: deleteError } = await supabase.from('evidence').delete().eq('case_id', caseId);
    if (deleteError) throw deleteError;

    const { data, error: insertError } = await supabase
      .from('evidence')
      .insert(normalizedItems)
      .select('id, case_id, title, evidence_type, content, display_order')
      .order('display_order', { ascending: true });

    if (insertError) throw insertError;

    return res.status(200).json({ evidence: data ?? [] });
  } catch (err) {
    return next(err);
  }
}

export async function saveCaseRubric(req, res, next) {
  try {
    const { caseId } = req.params;
    const {
      criteria = [],
      expected_conclusion = '',
      acceptable_alternatives = [],
      progressive_hints = [],
    } = req.body ?? {};

    if (!Array.isArray(criteria) || criteria.length === 0) {
      throw createHttpError(400, 'INVALID_CRITERIA', 'Provide at least one rubric criterion.');
    }

    const cleanConclusion =
      typeof expected_conclusion === 'string' ? expected_conclusion.trim() : '';
    if (cleanConclusion.length < 10) {
      throw createHttpError(
        400,
        'INVALID_CONCLUSION',
        'Expected conclusion must be at least 10 characters.',
      );
    }

    const cleanAlternatives = Array.isArray(acceptable_alternatives)
      ? acceptable_alternatives.map((s) => String(s).trim()).filter(Boolean)
      : [];

    const cleanHints = Array.isArray(progressive_hints)
      ? progressive_hints
          .map((h, idx) => ({
            level: Number(h?.level) || idx + 1,
            hint: typeof h?.hint === 'string' ? h.hint.trim() : '',
          }))
          .filter((h) => h.hint.length > 0)
      : [];

    const supabase = getSupabaseAdmin();
    await ensureCaseExists(supabase, caseId);

    const rows = criteria.map((item, idx) => {
      const criterion = typeof item?.criterion === 'string' ? item.criterion.trim() : '';
      const weight = Number(item?.weight);
      const signals = Array.isArray(item?.expected_signals)
        ? item.expected_signals.map((s) => String(s).trim()).filter(Boolean)
        : [];

      if (!criterion) {
        throw createHttpError(400, 'INVALID_CRITERION_NAME', `Criterion #${idx + 1} needs a name.`);
      }
      if (!Number.isFinite(weight) || weight <= 0 || weight > 100) {
        throw createHttpError(
          400,
          'INVALID_CRITERION_WEIGHT',
          `Criterion "${criterion}" weight must be between 1 and 100.`,
        );
      }

      return {
        case_id: caseId,
        criterion,
        weight,
        expected_signals: signals,
        private_answer_data:
          idx === 0
            ? {
                expected_conclusion: cleanConclusion,
                acceptable_alternatives: cleanAlternatives,
                progressive_hints: cleanHints,
              }
            : {},
      };
    });

    const { error: deleteError } = await supabase.from('case_rubrics').delete().eq('case_id', caseId);
    if (deleteError) throw deleteError;

    const { data, error: insertError } = await supabase
      .from('case_rubrics')
      .insert(rows)
      .select('id, case_id, criterion, weight, expected_signals, private_answer_data');

    if (insertError) throw insertError;

    return res.status(200).json({ rubrics: data ?? [] });
  } catch (err) {
    return next(err);
  }
}

export async function publishCase(req, res, next) {
  try {
    const { caseId } = req.params;
    const supabase = getSupabaseAdmin();
    const caseRow = await ensureCaseExists(supabase, caseId);

    const [evidenceRes, rubricRes] = await Promise.all([
      supabase.from('evidence').select('id').eq('case_id', caseId),
      supabase.from('case_rubrics').select('criterion, weight, private_answer_data').eq('case_id', caseId),
    ]);

    if (evidenceRes.error) throw evidenceRes.error;
    if (rubricRes.error) throw rubricRes.error;

    const evidenceCount = (evidenceRes.data ?? []).length;
    const rubrics = rubricRes.data ?? [];
    const totalWeight = rubrics.reduce((sum, r) => sum + (Number(r.weight) || 0), 0);

    const hints = [];
    let hasConclusion = false;
    for (const r of rubrics) {
      if (r.private_answer_data?.expected_conclusion) {
        hasConclusion = true;
      }
      if (Array.isArray(r.private_answer_data?.progressive_hints)) {
        hints.push(...r.private_answer_data.progressive_hints);
      }
    }

    const hintLevelsPresent = new Set(
      hints.filter((h) => typeof h?.hint === 'string' && h.hint.trim().length > 0).map((h) => Number(h.level)),
    );

    const validationErrors = [];
    if (evidenceCount < 4) {
      validationErrors.push(`At least 4 evidence items are required (currently ${evidenceCount}).`);
    }
    if (Math.abs(totalWeight - 100) > 0.01) {
      validationErrors.push(`Rubric weights must sum to 100% (currently ${totalWeight}%).`);
    }
    if (!hasConclusion) {
      validationErrors.push('An expected conclusion is required before publishing.');
    }
    if (!hintLevelsPresent.has(1) || !hintLevelsPresent.has(2) || !hintLevelsPresent.has(3)) {
      validationErrors.push('All 3 progressive hints (Levels 1, 2, and 3) are required.');
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        error: {
          code: 'PUBLISH_VALIDATION_FAILED',
          message: validationErrors.join(' '),
          validation_errors: validationErrors,
          requestId: req.requestId,
        },
      });
    }

    const { data: published, error: updateError } = await supabase
      .from('cases')
      .update({ status: 'published' })
      .eq('id', caseId)
      .select('id, title, category, difficulty, briefing, objective, status, created_at')
      .single();

    if (updateError) throw updateError;

    return res.status(200).json({
      case: published ?? { ...caseRow, status: 'published' },
      published: true,
    });
  } catch (err) {
    return next(err);
  }
}

export async function generateAiDraftCase(req, res, next) {
  try {
    const {
      topic,
      category = 'Logical Mystery',
      difficulty = 'Intermediate',
    } = req.body ?? {};

    const cleanTopic = typeof topic === 'string' ? topic.trim() : '';
    if (cleanTopic.length < 5) {
      throw createHttpError(400, 'INVALID_TOPIC', 'Provide a case topic (at least 5 characters).');
    }

    const cleanCategory = typeof category === 'string' ? category.trim() : 'Logical Mystery';
    const cleanDifficulty = VALID_DIFFICULTIES.has(difficulty) ? difficulty : 'Intermediate';

    const { generated, modelUsed } = await generateDraftCaseFromTopic({
      topic: cleanTopic,
      category: cleanCategory,
      difficulty: cleanDifficulty,
    });

    const supabase = getSupabaseAdmin();

    // Always save as 'draft' so a human reviews before publishing
    const { data: createdCase, error: caseError } = await supabase
      .from('cases')
      .insert({
        title: generated.title,
        category: cleanCategory,
        difficulty: cleanDifficulty,
        briefing: generated.briefing,
        objective: generated.objective,
        status: 'draft',
      })
      .select('id, title, category, difficulty, briefing, objective, status, created_at')
      .single();

    if (caseError) throw caseError;

    const evidenceRows = generated.evidence.map((item) => ({
      ...item,
      case_id: createdCase.id,
    }));

    const { data: createdEvidence, error: evError } = await supabase
      .from('evidence')
      .insert(evidenceRows)
      .select('id, case_id, title, evidence_type, content, display_order')
      .order('display_order', { ascending: true });

    if (evError) throw evError;

    // Insert canonical clue links mapped to newly inserted evidence UUIDs
    const linkRows = generated.clue_links
      .map((l) => {
        const src = createdEvidence[l.source_index];
        const tgt = createdEvidence[l.target_index];
        if (!src || !tgt || src.id === tgt.id) return null;
        return {
          case_id: createdCase.id,
          source_evidence_id: src.id,
          target_evidence_id: tgt.id,
          relationship_type: l.relationship_type,
        };
      })
      .filter(Boolean);

    if (linkRows.length > 0) {
      await supabase.from('case_clue_links').insert(linkRows);
    }

    const rubricRows = generated.rubric_criteria.map((c, idx) => ({
      case_id: createdCase.id,
      criterion: c.criterion,
      weight: c.weight,
      expected_signals: c.expected_signals,
      private_answer_data:
        idx === 0
          ? {
              expected_conclusion: generated.expected_conclusion,
              acceptable_alternatives: generated.acceptable_alternatives,
              progressive_hints: generated.progressive_hints,
            }
          : {},
    }));

    const { data: createdRubrics, error: rubricError } = await supabase
      .from('case_rubrics')
      .insert(rubricRows)
      .select('id, case_id, criterion, weight, expected_signals, private_answer_data');

    if (rubricError) throw rubricError;

    return res.status(201).json({
      case: createdCase,
      evidence: createdEvidence ?? [],
      rubrics: createdRubrics ?? [],
      generated_meta: {
        expected_conclusion: generated.expected_conclusion,
        acceptable_alternatives: generated.acceptable_alternatives,
        progressive_hints: generated.progressive_hints,
        model_used: modelUsed,
      },
    });
  } catch (err) {
    return next(err);
  }
}
