import { getSupabaseAdmin } from '../config/supabase.js';
import { generateDebriefSummary } from '../services/openRouterService.js';
import {
  buildHintSummary,
  evaluateAndUnlockAchievements,
  evaluateVerdict,
} from '../services/scoringService.js';
import { updateSkillsForCompletion } from '../services/skillService.js';
import { recordSecurityEvent } from '../services/securityAuditLog.js';
import { createHttpError, isValidUuid } from '../utils/validation.js';

export async function submitVerdict(req, res, next) {
  try {
    const investigationId = req.params.id;
    if (!isValidUuid(investigationId)) {
      throw createHttpError(404, 'INVESTIGATION_NOT_FOUND', 'Investigation not found');
    }

    const {
      verdict,
      explanation,
      selected_evidence_ids = [],
      elapsed_seconds = null,
    } = req.body ?? {};
    const cleanVerdict = typeof verdict === 'string' ? verdict.trim() : '';
    const cleanExplanation = typeof explanation === 'string' ? explanation.trim() : '';

    if (cleanVerdict.length < 3) {
      throw createHttpError(400, 'INVALID_VERDICT', 'Provide a concise final verdict.');
    }
    if (cleanExplanation.length < 15) {
      throw createHttpError(
        400,
        'INVALID_EXPLANATION',
        'Explain your reasoning in at least 15 characters.',
      );
    }
    if (!Array.isArray(selected_evidence_ids)) {
      throw createHttpError(
        400,
        'INVALID_EVIDENCE_SELECTION',
        'selected_evidence_ids must be an array.',
      );
    }

    const supabase = getSupabaseAdmin();

    // Verify ownership
    const { data: investigation, error: invError } = await supabase
      .from('investigations')
      .select('id, user_id, case_id, status')
      .eq('id', investigationId)
      .maybeSingle();

    if (invError) throw invError;
    if (!investigation) {
      throw createHttpError(404, 'INVESTIGATION_NOT_FOUND', 'Investigation not found');
    }
    if (investigation.user_id !== req.user.id) {
      throw createHttpError(403, 'FORBIDDEN', 'You do not have access to this investigation');
    }

    // Reject duplicate submissions with 409 Conflict
    const { data: existingSubmission, error: existingError } = await supabase
      .from('submissions')
      .select('id')
      .eq('investigation_id', investigationId)
      .maybeSingle();

    if (existingError) throw existingError;
    if (existingSubmission) {
      throw createHttpError(
        409,
        'ALREADY_SUBMITTED',
        'A final verdict has already been submitted for this investigation.',
      );
    }

    // Load case info, private rubric, and hint/event telemetry in parallel
    const [caseRes, rubricRes, mentorRes, eventsRes, connRes] = await Promise.all([
      supabase
        .from('cases')
        .select('id, title, category, difficulty')
        .eq('id', investigation.case_id)
        .single(),
      supabase
        .from('case_rubrics')
        .select('criterion, weight, expected_signals, private_answer_data')
        .eq('case_id', investigation.case_id),
      supabase
        .from('mentor_interactions')
        .select('hint_level, created_at')
        .eq('investigation_id', investigation.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('investigation_events')
        .select('event_type, payload, created_at')
        .eq('investigation_id', investigation.id)
        .eq('event_type', 'evidence_viewed'),
      supabase
        .from('clue_connections')
        .select('id')
        .eq('investigation_id', investigation.id),
    ]);

    if (caseRes.error) throw caseRes.error;
    if (rubricRes.error) throw rubricRes.error;

    const mentorRows = mentorRes.data ?? [];
    const hintsUsed = mentorRows.reduce(
      (max, row) => Math.max(max, Number(row.hint_level) || 0),
      0,
    );
    const firstHintAt = mentorRows.find((r) => (Number(r.hint_level) || 0) > 0)?.created_at ?? null;
    const viewedEvents = eventsRes.data ?? [];
    const uniqueViewedBeforeHint = new Set(
      viewedEvents
        .filter((ev) => !firstHintAt || ev.created_at <= firstHintAt)
        .map((ev) => ev.payload?.evidence_id ?? ev.payload?.evidenceId)
        .filter(Boolean),
    ).size;

    const hintSummary = buildHintSummary({
      hintsUsed,
      evidenceReviewedBeforeHint: uniqueViewedBeforeHint,
      clueConnectionsBeforeHint: (connRes.data ?? []).length,
    });

    const rubricRows = rubricRes.data ?? [];
    const { totalScore, criterionScores, missedEvidenceIds, feedback } = evaluateVerdict({
      verdict: cleanVerdict,
      explanation: cleanExplanation,
      selectedEvidenceIds: selected_evidence_ids,
      rubricRows,
    });

    const debrief = await generateDebriefSummary({
      caseTitle: caseRes.data.title,
      verdict: cleanVerdict,
      explanation: cleanExplanation,
      totalScore,
      canonicalConclusion: feedback.canonical_conclusion,
      fallbackSummary: feedback.summary,
    });

    const enrichedFeedback = {
      ...feedback,
      summary: debrief.summary,
      model_used: debrief.modelUsed,
      hint_summary: hintSummary,
    };

    // Persist submission
    const { data: submission, error: subError } = await supabase
      .from('submissions')
      .insert({
        investigation_id: investigation.id,
        verdict: cleanVerdict,
        explanation: cleanExplanation,
        selected_evidence_ids,
      })
      .select('id, investigation_id, verdict, explanation, selected_evidence_ids, submitted_at')
      .single();

    if (subError) {
      if (subError.code === '23505') {
        throw createHttpError(
          409,
          'ALREADY_SUBMITTED',
          'A final verdict has already been submitted for this investigation.',
        );
      }
      throw subError;
    }

    // Persist evaluation
    const { data: evaluation, error: evalError } = await supabase
      .from('evaluations')
      .insert({
        submission_id: submission.id,
        total_score: totalScore,
        criterion_scores: criterionScores,
        feedback: enrichedFeedback,
      })
      .select('id, submission_id, total_score, criterion_scores, feedback, created_at')
      .single();

    if (evalError) throw evalError;

    // Mark investigation completed and record verdict_submitted event
    recordSecurityEvent({
      eventType: 'verdict_locked',
      userId: req.user.id,
      investigationId: investigation.id,
      severity: 'info',
      metadata: { total_score: totalScore },
    });

    await Promise.all([
      supabase
        .from('investigations')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
        })
        .eq('id', investigation.id),
      supabase.from('investigation_events').insert({
        investigation_id: investigation.id,
        event_type: 'verdict_submitted',
        payload: {
          total_score: totalScore,
          ...(Number.isFinite(Number(elapsed_seconds))
            ? { elapsed_seconds: Math.max(0, Math.round(Number(elapsed_seconds))) }
            : {}),
        },
      }),
    ]);

    // Update rolling 7-skill practice indicators & rank
    const [skillUpdate, newlyUnlocked] = await Promise.all([
      updateSkillsForCompletion({
        userId: req.user.id,
        caseCategory: caseRes.data.category,
        criterionScores,
        totalScore,
      }),
      evaluateAndUnlockAchievements(req.user.id, investigation.id, {
        missedEvidenceIds,
      }).catch(() => []),
    ]);

    return res.status(201).json({
      submission,
      evaluation,
      hint_summary: hintSummary,
      skills_practiced: skillUpdate.skillsPracticed,
      investigator_rank: skillUpdate.investigatorRank,
      newly_unlocked: newlyUnlocked,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getVerdictEvaluation(req, res, next) {
  try {
    const investigationId = req.params.id;
    if (!isValidUuid(investigationId)) {
      throw createHttpError(404, 'INVESTIGATION_NOT_FOUND', 'Investigation not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: investigation, error: invError } = await supabase
      .from('investigations')
      .select('id, user_id, case_id, status, started_at, completed_at, cases(id, title, category, difficulty)')
      .eq('id', investigationId)
      .maybeSingle();

    if (invError) throw invError;
    if (!investigation) {
      throw createHttpError(404, 'INVESTIGATION_NOT_FOUND', 'Investigation not found');
    }
    if (investigation.user_id !== req.user.id) {
      throw createHttpError(403, 'FORBIDDEN', 'You do not have access to this investigation');
    }

    const { data: submission, error: subError } = await supabase
      .from('submissions')
      .select('id, investigation_id, verdict, explanation, selected_evidence_ids, submitted_at')
      .eq('investigation_id', investigation.id)
      .maybeSingle();

    if (subError) throw subError;

    let evaluation = null;
    let counterfactuals = null;
    let reasoningDiff = null;
    let replayTimeline = [];
    let hypothesisSnapshots = [];

    if (submission) {
      const [evalRes, rubricRes, canonicalLinksRes, userConnectionsRes, eventsRes] =
        await Promise.all([
          supabase
            .from('evaluations')
            .select('id, submission_id, total_score, criterion_scores, feedback, created_at')
            .eq('submission_id', submission.id)
            .maybeSingle(),
          supabase
            .from('case_rubrics')
            .select('criterion, private_answer_data')
            .eq('case_id', investigation.case_id),
          supabase
            .from('case_clue_links')
            .select('id, source_evidence_id, target_evidence_id, relationship_type')
            .eq('case_id', investigation.case_id),
          supabase
            .from('clue_connections')
            .select('id, evidence_a_id, evidence_b_id, user_label')
            .eq('investigation_id', investigation.id),
          supabase
            .from('investigation_events')
            .select('id, event_type, payload, created_at')
            .eq('investigation_id', investigation.id)
            .in('event_type', [
              'evidence_viewed',
              'clue_connected',
              'hint_requested',
              'hypothesis_snapshot',
              'verdict_submitted',
            ])
            .order('created_at', { ascending: true }),
        ]);

      if (evalRes.error) throw evalRes.error;
      if (rubricRes.error) throw rubricRes.error;
      evaluation = evalRes.data;

      const allEvents = eventsRes.data ?? [];
      hypothesisSnapshots = allEvents
        .filter((ev) => ev.event_type === 'hypothesis_snapshot' && ev.payload?.text)
        .map((ev) => ({
          id: ev.id,
          timestamp: ev.created_at,
          text: ev.payload.text,
          evidenceCount: ev.payload.evidence_count ?? 0,
        }));

      const startMs = Date.parse(investigation.started_at);
      replayTimeline = allEvents
        .filter((ev) => ev.event_type !== 'hypothesis_snapshot')
        .map((ev) => {
          const evMs = Date.parse(ev.created_at);
          const diffSec =
            Number.isFinite(startMs) && Number.isFinite(evMs)
              ? Math.max(0, Math.round((evMs - startMs) / 1000))
              : 0;
          const mins = String(Math.floor(diffSec / 60)).padStart(2, '0');
          const secs = String(diffSec % 60).padStart(2, '0');
          return {
            id: ev.id,
            event_type: ev.event_type,
            relative_time: `+${mins}:${secs}`,
            payload: ev.payload ?? {},
            created_at: ev.created_at,
          };
        });

      reasoningDiff = {
        canonical_links: canonicalLinksRes.data ?? [],
        user_connections: userConnectionsRes.data ?? [],
      };

      // Strictly post-submission: extract acceptable alternatives & contradiction notes
      const rubrics = rubricRes.data ?? [];
      let expectedConclusion = evaluation?.feedback?.canonical_conclusion ?? null;
      let acceptableAlternatives = [];
      let contradictionNotes = [];
      let eliminatedHypotheses = [];

      for (const row of rubrics) {
        const priv = row?.private_answer_data ?? {};
        if (!expectedConclusion && priv.expected_conclusion) {
          expectedConclusion = priv.expected_conclusion;
        }
        if (Array.isArray(priv.acceptable_alternatives)) {
          acceptableAlternatives = priv.acceptable_alternatives;
        }
        if (Array.isArray(priv.contradiction_notes)) {
          contradictionNotes = priv.contradiction_notes;
        }
        if (Array.isArray(priv.eliminated_hypotheses)) {
          eliminatedHypotheses = priv.eliminated_hypotheses;
        }
      }

      if (contradictionNotes.length === 0 && eliminatedHypotheses.length > 0) {
        contradictionNotes = eliminatedHypotheses.map((theory) => ({
          theory,
          status: 'Contradicted',
          evidence_refs: ['EV-01', 'EV-03', 'EV-05'],
          explanation: `Key records in the dossier rule out "${theory}" when timestamps and physical checks are compared side-by-side.`,
        }));
      }

      counterfactuals = {
        expected_conclusion: expectedConclusion,
        acceptable_alternatives: acceptableAlternatives,
        contradiction_notes: contradictionNotes,
      };
    }

    return res.status(200).json({
      investigation,
      submission: submission ?? null,
      evaluation,
      counterfactuals,
      reasoning_diff: reasoningDiff,
      replay_timeline: replayTimeline,
      hypothesis_snapshots: hypothesisSnapshots,
    });
  } catch (err) {
    return next(err);
  }
}
