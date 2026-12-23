export { evaluateAndUnlockAchievements } from './achievementService.js';

function clampScore(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, num));
}

/**
 * Scores a single rubric criterion against the combined verdict + explanation text
 * and optional key_evidence_ids overlap.
 */
export function scoreCriterion({
  combinedText = '',
  expectedSignals = [],
  selectedEvidenceIds = [],
  keyEvidenceIds = [],
}) {
  const normalizedText = String(combinedText).toLowerCase();
  const signals = Array.isArray(expectedSignals) ? expectedSignals : [];

  const matchedSignals = [];
  const missedSignals = [];

  for (const signal of signals) {
    const clean = String(signal).trim().toLowerCase();
    if (!clean) continue;
    if (normalizedText.includes(clean)) {
      matchedSignals.push(signal);
    } else {
      missedSignals.push(signal);
    }
  }

  const signalRatio =
    signals.length > 0 ? matchedSignals.length / Math.max(1, matchedSignals.length + missedSignals.length) : 0.5;

  // Factor in key evidence selection if this criterion specifies key_evidence_ids
  const selectedSet = new Set(Array.isArray(selectedEvidenceIds) ? selectedEvidenceIds : []);
  const keyIds = Array.isArray(keyEvidenceIds) ? keyEvidenceIds : [];
  let evidenceBonus = 0;
  let missedEvidenceIds = [];

  if (keyIds.length > 0) {
    const matchedEvidenceCount = keyIds.filter((id) => selectedSet.has(id)).length;
    missedEvidenceIds = keyIds.filter((id) => !selectedSet.has(id));
    const evidenceRatio = matchedEvidenceCount / keyIds.length;
    // Blend 75% signal coverage + 25% evidence selection coverage
    const blended = signalRatio * 0.75 + evidenceRatio * 0.25;
    const score = Math.round(clampScore(blended * 100 + (matchedSignals.length > 0 ? 10 : 0)));
    return {
      score,
      matchedSignals,
      missedSignals,
      missedEvidenceIds,
    };
  }

  if (matchedSignals.length === 0 && normalizedText.trim().length < 25) {
    return {
      score: 15,
      matchedSignals,
      missedSignals,
      missedEvidenceIds,
    };
  }

  evidenceBonus = matchedSignals.length > 0 ? 12 : 0;
  const score = Math.round(clampScore(signalRatio * 100 + evidenceBonus));

  return {
    score,
    matchedSignals,
    missedSignals,
    missedEvidenceIds,
  };
}

/**
 * Deterministic rubric evaluation engine for CASE ZERO verdict submissions.
 */
export function evaluateVerdict({
  verdict = '',
  explanation = '',
  selectedEvidenceIds = [],
  rubricRows = [],
}) {
  const combinedText = `${String(verdict).trim()}\n${String(explanation).trim()}`;
  const rows = Array.isArray(rubricRows) ? rubricRows : [];

  let weightedSum = 0;
  let totalWeight = 0;
  const criterionScores = {};
  const strengths = [];
  const improvements = [];
  const missedEvidenceSet = new Set();
  let canonicalConclusion = null;

  for (const row of rows) {
    const weight = Number(row.weight) || 1;
    const keyEvidenceIds = row.private_answer_data?.key_evidence_ids ?? [];
    const result = scoreCriterion({
      combinedText,
      expectedSignals: row.expected_signals,
      selectedEvidenceIds,
      keyEvidenceIds,
    });

    criterionScores[row.criterion] = {
      score: result.score,
      weight,
      matched_signals: result.matchedSignals,
      missed_signals: result.missedSignals,
    };

    weightedSum += result.score * weight;
    totalWeight += weight;

    for (const id of result.missedEvidenceIds) {
      missedEvidenceSet.add(id);
    }

    if (result.matchedSignals.length > 0) {
      strengths.push(
        `Strong coverage on ${row.criterion.replaceAll('_', ' ')}: referenced ${result.matchedSignals
          .slice(0, 3)
          .join(', ')}.`,
      );
    }

    if (result.missedSignals.length > 0) {
      improvements.push(
        `Strengthen ${row.criterion.replaceAll('_', ' ')} by addressing: ${result.missedSignals
          .slice(0, 3)
          .join(', ')}.`,
      );
    }

    if (!canonicalConclusion && row.private_answer_data?.expected_conclusion) {
      canonicalConclusion = row.private_answer_data.expected_conclusion;
    }
  }

  if (missedEvidenceSet.size > 0) {
    improvements.push(
      `Missing ${missedEvidenceSet.size} key evidence item(s) in your citation selection.`,
    );
  }

  const totalScore =
    totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) / 100 : 50;

  let summary;
  if (totalScore >= 80) {
    summary = 'Thorough, evidence-backed reasoning that aligns strongly with the case record.';
  } else if (totalScore >= 45) {
    summary =
      'Solid investigative direction, though key evidence citations or reasoning links are missing.';
  } else {
    summary =
      'Initial hypothesis is too brief or unsupported. Revisit the evidence items and explain how they connect.';
  }

  return {
    totalScore,
    criterionScores,
    missedEvidenceIds: [...missedEvidenceSet],
    feedback: {
      summary,
      strengths,
      improvements,
      canonical_conclusion: canonicalConclusion,
    },
  };
}

/**
 * Builds a constructive, non-judgmental hint-efficiency insight summary
 * rewarding independent exploration before asking for help.
 */
export function buildHintSummary({
  hintsUsed = 0,
  evidenceReviewedBeforeHint = 0,
  clueConnectionsBeforeHint = 0,
} = {}) {
  const safeHints = Math.max(0, Math.min(3, Number(hintsUsed) || 0));
  const reviewedCount = Math.max(0, Number(evidenceReviewedBeforeHint) || 0);
  const linksCount = Math.max(0, Number(clueConnectionsBeforeHint) || 0);

  let reflectionNote;
  if (safeHints === 0) {
    reflectionNote =
      reviewedCount > 0
        ? `You inspected ${reviewedCount} evidence item(s) and solved the case independently without requesting any hints — strong analytical autonomy!`
        : 'You solved the case independently with 0 hints used — great self-directed reasoning!';
  } else if (reviewedCount >= 3) {
    reflectionNote = `You inspected ${reviewedCount} evidence items before requesting your first hint — strong independent exploration before seeking a nudge.`;
  } else if (linksCount > 0) {
    reflectionNote = `You connected ${linksCount} clue pair(s) while using ${safeHints} Socratic hint(s). Reviewing more evidence first can sharpen your initial hypothesis even further.`;
  } else {
    reflectionNote = `You used ${safeHints} Socratic hint(s). Next time, try inspecting 3+ evidence items or linking two clues on the board before asking for a nudge.`;
  }

  return {
    hints_used: safeHints,
    evidence_reviewed_before_hint: reviewedCount,
    reflection_note: reflectionNote,
  };
}
