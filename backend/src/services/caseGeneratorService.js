import { generateTaskCompletion, isOpenRouterConfigured } from './openRouterService.js';
import { createHttpError } from '../utils/validation.js';

const VALID_EVIDENCE_TYPES = new Set([
  'document',
  'log',
  'email',
  'report',
  'record',
  'transcript',
  'data',
  'timeline',
]);

function extractJsonObject(rawText) {
  const trimmed = String(rawText ?? '').trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  return JSON.parse(candidate);
}

/**
 * Deterministically validates AI-generated case structure before persisting as draft.
 */
export function validateGeneratedCase(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new Error('Generated payload is not a JSON object.');
  }

  const title = typeof payload.title === 'string' ? payload.title.trim() : '';
  const briefing = typeof payload.briefing === 'string' ? payload.briefing.trim() : '';
  const objective = typeof payload.objective === 'string' ? payload.objective.trim() : '';
  const expectedConclusion =
    typeof payload.expected_conclusion === 'string' ? payload.expected_conclusion.trim() : '';

  if (title.length < 3 || briefing.length < 20 || objective.length < 10) {
    throw new Error('Generated case is missing valid title, briefing, or objective.');
  }
  if (expectedConclusion.length < 10) {
    throw new Error('Generated case is missing expected_conclusion.');
  }

  const rawEvidence = Array.isArray(payload.evidence) ? payload.evidence : [];
  if (rawEvidence.length < 4) {
    throw new Error(`Expected at least 4 evidence items, got ${rawEvidence.length}.`);
  }

  const evidence = rawEvidence.slice(0, 6).map((item, idx) => {
    const evTitle = typeof item?.title === 'string' ? item.title.trim() : '';
    const evType = VALID_EVIDENCE_TYPES.has(item?.evidence_type)
      ? item.evidence_type
      : 'document';
    const evContent = typeof item?.content === 'string' ? item.content.trim() : '';
    if (evTitle.length < 2 || evContent.length < 10) {
      throw new Error(`Generated evidence item #${idx + 1} is incomplete.`);
    }
    return {
      title: evTitle,
      evidence_type: evType,
      content: evContent,
      display_order: idx + 1,
    };
  });

  const rawHints = Array.isArray(payload.progressive_hints) ? payload.progressive_hints : [];
  const hints = [1, 2, 3].map((level, idx) => {
    const found = rawHints.find((h) => Number(h?.level) === level) ?? rawHints[idx];
    const hintText =
      typeof found === 'string'
        ? found.trim()
        : typeof found?.hint === 'string'
          ? found.hint.trim()
          : '';
    if (hintText.length < 8) {
      throw new Error(`Missing progressive hint for level ${level}.`);
    }
    return { level, hint: hintText };
  });

  const rawCriteria = Array.isArray(payload.rubric_criteria) ? payload.rubric_criteria : [];
  if (rawCriteria.length === 0) {
    throw new Error('Generated case is missing rubric_criteria.');
  }

  const rubricCriteria = rawCriteria.map((c, idx) => {
    const criterion = typeof c?.criterion === 'string' ? c.criterion.trim() : `criterion_${idx + 1}`;
    const weight = Number(c?.weight);
    const signals = Array.isArray(c?.expected_signals)
      ? c.expected_signals.map((s) => String(s).trim()).filter(Boolean)
      : [];
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error(`Invalid weight for criterion "${criterion}".`);
    }
    return { criterion, weight, expected_signals: signals };
  });

  const totalWeight = rubricCriteria.reduce((sum, c) => sum + c.weight, 0);
  if (Math.abs(totalWeight - 100) > 0.01) {
    throw new Error(`Rubric weights must sum to 100% (got ${totalWeight}%).`);
  }

  const alternatives = Array.isArray(payload.acceptable_alternatives)
    ? payload.acceptable_alternatives.map((s) => String(s).trim()).filter(Boolean)
    : [];

  const clueLinks = Array.isArray(payload.clue_links)
    ? payload.clue_links
        .map((l) => ({
          source_index: Number(l?.source_index),
          target_index: Number(l?.target_index),
          relationship_type:
            typeof l?.relationship_type === 'string' && l.relationship_type.trim()
              ? l.relationship_type.trim()
              : 'supports_hypothesis',
        }))
        .filter(
          (l) =>
            Number.isInteger(l.source_index) &&
            Number.isInteger(l.target_index) &&
            l.source_index >= 0 &&
            l.target_index >= 0 &&
            l.source_index < evidence.length &&
            l.target_index < evidence.length &&
            l.source_index !== l.target_index,
        )
    : [];

  return {
    title,
    briefing,
    objective,
    evidence,
    clue_links: clueLinks,
    expected_conclusion: expectedConclusion,
    acceptable_alternatives: alternatives,
    progressive_hints: hints,
    rubric_criteria: rubricCriteria,
  };
}

export async function generateDraftCaseFromTopic({
  topic,
  category = 'Logical Mystery',
  difficulty = 'Intermediate',
}) {
  if (!isOpenRouterConfigured('debrief')) {
    throw createHttpError(
      503,
      'OPENROUTER_NOT_CONFIGURED',
      'OpenRouter is not configured on the server. Set OPENROUTER_API_KEY and OPENROUTER_DEBRIEF_MODEL (or OPENROUTER_MODEL) to use AI draft generation.',
    );
  }

  const systemPrompt = [
    'You are a Senior Educational Mystery Designer for CASE ZERO.',
    'Generate a realistic, non-graphic, fictional mystery case in STRICT JSON ONLY (no markdown prose outside JSON).',
    'Required JSON schema:',
    '{',
    '  "title": string,',
    '  "briefing": string (2-3 sentences),',
    '  "objective": string (1 sentence),',
    '  "evidence": [4 to 5 objects: { "title": string, "evidence_type": "document"|"log"|"email"|"report"|"record"|"transcript"|"data"|"timeline", "content": string }],',
    '  "clue_links": [2 to 3 objects: { "source_index": 0-based int, "target_index": 0-based int, "relationship_type": snake_case_string }],',
    '  "expected_conclusion": string,',
    '  "acceptable_alternatives": [2 strings],',
    '  "progressive_hints": [{ "level": 1, "hint": string }, { "level": 2, "hint": string }, { "level": 3, "hint": string }],',
    '  "rubric_criteria": [',
    '    { "criterion": "verdict_accuracy", "weight": 30, "expected_signals": [3-5 lowercase keywords] },',
    '    { "criterion": "evidence_usage", "weight": 30, "expected_signals": [3-5 lowercase keywords] },',
    '    { "criterion": "logical_reasoning", "weight": 25, "expected_signals": [3-5 lowercase keywords] },',
    '    { "criterion": "explanation_quality", "weight": 15, "expected_signals": [2-4 lowercase keywords] }',
    '  ]',
    '}',
  ].join('\n');

  const completion = await generateTaskCompletion({
    task: 'debrief',
    temperature: 0.5,
    maxTokens: 1600,
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `Create a ${difficulty} difficulty ${category} case about: ${topic}`,
      },
    ],
  });

  let parsed;
  try {
    parsed = extractJsonObject(completion.content);
    return {
      generated: validateGeneratedCase(parsed),
      modelUsed: completion.model,
    };
  } catch (err) {
    throw createHttpError(
      502,
      'INVALID_AI_CASE_STRUCTURE',
      `AI draft failed structural validation: ${err.message}`,
    );
  }
}
