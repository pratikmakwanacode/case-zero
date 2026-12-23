import { getSupabaseAdmin } from '../config/supabase.js';
import {
  generateTaskCompletion,
  isOpenRouterConfigured,
} from '../services/openRouterService.js';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DIMENSION_LABELS = {
  conclusion_quality: 'Conclusion quality',
  evidence_usage: 'Evidence usage',
  logical_reasoning: 'Logical reasoning',
  explanation_quality: 'Explanation quality',
};

function normalizeCriterionKey(rawKey = '') {
  const clean = String(rawKey).trim().toLowerCase().replace(/[\s-]+/g, '_');
  if (clean.includes('conclusion')) return 'conclusion_quality';
  if (clean.includes('evidence')) return 'evidence_usage';
  if (clean.includes('logic') || clean.includes('reason')) return 'logical_reasoning';
  if (clean.includes('explain') || clean.includes('clarity')) return 'explanation_quality';
  return clean;
}

/**
 * Finds the lowest-scoring dimension from evaluations.criterion_scores.
 */
export function findLowestCriterion(criterionScores = {}) {
  const entries = Object.entries(criterionScores ?? {});
  if (entries.length === 0) {
    return { key: 'evidence_usage', label: DIMENSION_LABELS.evidence_usage, score: 0 };
  }

  let lowestKey = 'evidence_usage';
  let lowestScore = Infinity;

  for (const [rawKey, value] of entries) {
    const score =
      typeof value === 'object' && value !== null ? Number(value.score) : Number(value);
    const numeric = Number.isFinite(score) ? score : 0;
    const normalized = normalizeCriterionKey(rawKey);
    if (numeric < lowestScore) {
      lowestScore = numeric;
      lowestKey = normalized;
    }
  }

  return {
    key: lowestKey,
    label: DIMENSION_LABELS[lowestKey] ?? 'Evidence usage',
    score: Number.isFinite(lowestScore) ? Math.round(lowestScore) : 0,
  };
}

/**
 * Deterministic 60-second fallback drill grounded in the completed case
 * when OpenRouter is unavailable, rate-limited, or times out.
 */
export function buildFallbackDrill({
  dimensionKey = 'evidence_usage',
  caseTitle = 'this case',
  evidenceList = [],
}) {
  const evOne = evidenceList[0]?.title || 'the primary log entry';
  const evTwo = evidenceList[1]?.title || 'the secondary witness statement';

  switch (dimensionKey) {
    case 'conclusion_quality':
      return {
        prompt: `In "${caseTitle}", which statement frames a falsifiable, evidence-backed final conclusion rather than a vague suspicion?`,
        options: [
          `The timeline discrepancy between "${evOne}" and "${evTwo}" narrows the cause to one specific mechanism.`,
          'Something felt suspicious about the sequence of events, so the main suspect is probably responsible.',
          'All available records are equally likely to be right or wrong without further context.',
        ],
        correct_index: 0,
        explanation:
          'A strong conclusion states a specific mechanism or actor and ties it directly to verifiable records rather than intuition.',
      };

    case 'logical_reasoning':
      return {
        prompt: `Consider this 2-sentence argument about "${caseTitle}": "The badge log shows entry at 21:05, and the alarm triggered at 21:10. Therefore, the badge holder must have triggered the alarm." What is the hidden assumption?`,
        options: [
          'Only the badge holder could access that area between 21:05 and 21:10, and the badge was not borrowed or spoofed.',
          'The badge log and alarm system are stored in different rooms.',
          'The alarm always sounds exactly five minutes after any door opens.',
        ],
        correct_index: 0,
        explanation:
          'Correlation in time does not prove causation unless alternative access paths, shared badges, or clock offsets are ruled out.',
      };

    case 'explanation_quality':
      return {
        prompt: `Which 1-sentence summary communicates your reasoning in "${caseTitle}" most clearly to another investigator?`,
        options: [
          `"${evOne}" contradicts "${evTwo}" on the exact timestamp, which rules out the alibi and points to the true sequence.`,
          'I read the files and picked the answer that made the most sense after thinking about it.',
          'Check the evidence folder because the clues are in there.',
        ],
        correct_index: 0,
        explanation:
          'Clear explanations name the specific records compared, state the contradiction or link, and show how it narrows the verdict.',
      };

    case 'evidence_usage':
    default:
      return {
        prompt: `When defending a claim in "${caseTitle}", which practice provides the strongest evidentiary support?`,
        options: [
          `Cross-referencing "${evOne}" with "${evTwo}" to verify whether timestamps and actors align.`,
          'Citing a single uncorroborated claim because it sounds dramatic.',
          'Listing every file in the dossier without explaining which facts support your claim.',
        ],
        correct_index: 0,
        explanation:
          'Strong evidence usage pairs multiple independent records to corroborate or contradict a specific claim.',
      };
  }
}

function parseJsonDrill(rawText) {
  if (!rawText) return null;
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (
      typeof parsed?.prompt !== 'string' ||
      parsed.prompt.trim().length < 10 ||
      !Array.isArray(parsed?.options) ||
      parsed.options.length !== 3 ||
      parsed.options.some((opt) => typeof opt !== 'string' || opt.trim().length === 0)
    ) {
      return null;
    }

    const idx = Number(parsed.correct_index);
    if (!Number.isInteger(idx) || idx < 0 || idx > 2) {
      return null;
    }

    if (typeof parsed?.explanation !== 'string' || parsed.explanation.trim().length < 10) {
      return null;
    }

    return {
      prompt: parsed.prompt.trim(),
      options: parsed.options.map((opt) => opt.trim()),
      correct_index: idx,
      explanation: parsed.explanation.trim(),
    };
  } catch {
    return null;
  }
}

/**
 * POST /api/investigations/:id/drill
 * Generates a 60-second targeted micro-exercise based on the user's lowest-scoring
 * rubric dimension on a completed investigation.
 */
export async function postMiniDrill(req, res, next) {
  try {
    const supabase = getSupabaseAdmin();

    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(404).json({
        error: { code: 'INVESTIGATION_NOT_FOUND', message: 'Investigation not found.' },
      });
    }

    const { data: investigation, error: invError } = await supabase
      .from('investigations')
      .select('id, user_id, case_id, status, cases(id, title, category, difficulty)')
      .eq('id', id)
      .maybeSingle();

    if (invError) throw invError;
    if (!investigation) {
      return res.status(404).json({
        error: { code: 'INVESTIGATION_NOT_FOUND', message: 'Investigation not found.' },
      });
    }

    if (investigation.user_id !== req.user.id) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'You do not have access to this investigation.' },
      });
    }

    if (investigation.status !== 'completed') {
      return res.status(400).json({
        error: {
          code: 'INVESTIGATION_NOT_COMPLETED',
          message: 'Mini-drills are only available after completing an investigation.',
        },
      });
    }

    const { data: submission, error: subError } = await supabase
      .from('submissions')
      .select('id, verdict, explanation')
      .eq('investigation_id', investigation.id)
      .maybeSingle();

    if (subError) throw subError;
    if (!submission) {
      return res.status(400).json({
        error: {
          code: 'SUBMISSION_NOT_FOUND',
          message: 'No completed verdict submission found for this investigation.',
        },
      });
    }

    const { data: evaluation, error: evalError } = await supabase
      .from('evaluations')
      .select('total_score, criterion_scores')
      .eq('submission_id', submission.id)
      .maybeSingle();

    if (evalError) throw evalError;

    const lowest = findLowestCriterion(evaluation?.criterion_scores ?? {});

    const { data: evidenceRows, error: evError } = await supabase
      .from('evidence')
      .select('title, evidence_type, display_order')
      .eq('case_id', investigation.case_id)
      .order('display_order', { ascending: true });

    if (evError) throw evError;
    const evidenceList = evidenceRows ?? [];
    const caseTitle = investigation.cases?.title ?? 'Completed Case';

    let drillPayload = null;
    let isFallback = false;
    let modelUsed = 'static-fallback';

    if (isOpenRouterConfigured('mentor')) {
      try {
        const evidenceSummary = evidenceList
          .slice(0, 5)
          .map((e, i) => `EV-0${i + 1} (${e.evidence_type}): ${e.title}`)
          .join('\n');

        const result = await generateTaskCompletion({
          task: 'mentor',
          temperature: 0.35,
          maxTokens: 320,
          messages: [
            {
              role: 'system',
              content:
                'You are a CASE ZERO reasoning coach. Generate one concise 60-second multiple-choice micro-drill (3 options) targeting the user\'s lowest-scoring rubric dimension. Ground it in the case title and evidence list provided. Return STRICT JSON ONLY with keys: prompt (string), options (array of 3 concise strings), correct_index (0, 1, or 2), explanation (1-2 sentences). No markdown fences.',
            },
            {
              role: 'user',
              content: `Case: ${caseTitle} (${investigation.cases?.category ?? 'Mystery'})\nLowest Dimension: ${lowest.label} (${lowest.score}/100)\nEvidence Titles:\n${evidenceSummary}\n\nGenerate 1 targeted 60-second drill JSON.`,
            },
          ],
        });

        const parsed = parseJsonDrill(result.content);
        if (parsed) {
          drillPayload = parsed;
          modelUsed = result.model;
        }
      } catch {
        // Gracefully fall back below
      }
    }

    if (!drillPayload) {
      drillPayload = buildFallbackDrill({
        dimensionKey: lowest.key,
        caseTitle,
        evidenceList,
      });
      isFallback = true;
    }

    return res.status(200).json({
      drill: {
        target_dimension: lowest.label,
        dimension_key: lowest.key,
        lowest_score: lowest.score,
        ...drillPayload,
        is_fallback: isFallback,
        model: modelUsed,
      },
    });
  } catch (err) {
    return next(err);
  }
}
