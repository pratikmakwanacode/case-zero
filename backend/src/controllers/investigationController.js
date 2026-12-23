import { getSupabaseAdmin } from '../config/supabase.js';
import { evaluateConnectionSignal } from '../services/contradictionService.js';
import { createHttpError, isValidUuid } from '../utils/validation.js';

async function loadOwnedInvestigation(supabase, investigationId, userId, sandbox = null) {
  if (sandbox && sandbox.investigationId === investigationId && sandbox.userId === userId) {
    return {
      id: sandbox.investigationId,
      user_id: sandbox.userId,
      case_id: sandbox.caseId,
      status: sandbox.status,
    };
  }

  if (!isValidUuid(investigationId)) {
    throw createHttpError(404, 'INVESTIGATION_NOT_FOUND', 'Investigation not found');
  }

  const { data: investigation, error } = await supabase
    .from('investigations')
    .select('id, user_id, case_id, status, started_at, completed_at')
    .eq('id', investigationId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!investigation) {
    throw createHttpError(404, 'INVESTIGATION_NOT_FOUND', 'Investigation not found');
  }

  if (investigation.user_id !== userId) {
    throw createHttpError(403, 'FORBIDDEN', 'You do not have access to this investigation');
  }

  return investigation;
}

export async function createOrResumeInvestigation(req, res, next) {
  try {
    const { caseId } = req.body ?? {};

    if (!isValidUuid(caseId)) {
      throw createHttpError(400, 'INVALID_CASE_ID', 'A valid caseId UUID is required');
    }

    const supabase = getSupabaseAdmin();

    // Ensure case exists and is published
    const { data: caseRow, error: caseError } = await supabase
      .from('cases')
      .select('id')
      .eq('id', caseId)
      .eq('status', 'published')
      .maybeSingle();

    if (caseError) {
      throw caseError;
    }

    if (!caseRow) {
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Published case not found');
    }

    // Resume an existing active investigation if one exists
    const { data: existing, error: existingError } = await supabase
      .from('investigations')
      .select('id, user_id, case_id, status, started_at, completed_at')
      .eq('user_id', req.user.id)
      .eq('case_id', caseId)
      .eq('status', 'active')
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingError) {
      throw existingError;
    }

    if (existing) {
      return res.status(200).json({ investigation: existing, resumed: true });
    }

    // Otherwise create a new active investigation
    const { data: created, error: createError } = await supabase
      .from('investigations')
      .insert({
        user_id: req.user.id,
        case_id: caseId,
        status: 'active',
      })
      .select('id, user_id, case_id, status, started_at, completed_at')
      .single();

    if (createError) {
      throw createError;
    }

    // Record lifecycle event (best-effort; do not break creation if telemetry fails)
    await supabase.from('investigation_events').insert({
      investigation_id: created.id,
      event_type: 'investigation_started',
      payload: { case_id: caseId },
    });

    return res.status(201).json({ investigation: created, resumed: false });
  } catch (err) {
    return next(err);
  }
}

export async function getInvestigationState(req, res, next) {
  try {
    const supabase = getSupabaseAdmin();
    const investigation = await loadOwnedInvestigation(supabase, req.params.id, req.user.id);

    const [notesResult, connectionsResult, mentorResult, submissionResult] = await Promise.all([
      supabase
        .from('investigation_notes')
        .select('note_text, updated_at')
        .eq('investigation_id', investigation.id)
        .maybeSingle(),
      supabase
        .from('clue_connections')
        .select('id, investigation_id, evidence_a_id, evidence_b_id, user_label, created_at')
        .eq('investigation_id', investigation.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('mentor_interactions')
        .select('id, investigation_id, role, message, model, hint_level, created_at')
        .eq('investigation_id', investigation.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('submissions')
        .select('id, verdict, explanation, selected_evidence_ids, submitted_at')
        .eq('investigation_id', investigation.id)
        .maybeSingle(),
    ]);

    if (notesResult.error) throw notesResult.error;
    if (connectionsResult.error) throw connectionsResult.error;
    if (mentorResult.error) throw mentorResult.error;
    if (submissionResult.error) throw submissionResult.error;

    return res.status(200).json({
      investigation,
      note_text: notesResult.data?.note_text ?? '',
      note_updated_at: notesResult.data?.updated_at ?? null,
      clue_connections: connectionsResult.data ?? [],
      mentor_interactions: mentorResult.data ?? [],
      submission: submissionResult.data ?? null,
      has_submission: Boolean(submissionResult.data),
    });
  } catch (err) {
    return next(err);
  }
}

export async function upsertInvestigationNotes(req, res, next) {
  try {
    const { note_text } = req.body ?? {};

    if (typeof note_text !== 'string') {
      throw createHttpError(400, 'INVALID_NOTE_TEXT', 'note_text must be a string');
    }

    const supabase = getSupabaseAdmin();
    const investigation = await loadOwnedInvestigation(supabase, req.params.id, req.user.id);

    const { data, error } = await supabase
      .from('investigation_notes')
      .upsert(
        {
          investigation_id: investigation.id,
          note_text,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'investigation_id' },
      )
      .select('id, investigation_id, note_text, updated_at')
      .single();

    if (error) {
      throw error;
    }

    return res.status(200).json({ note: data });
  } catch (err) {
    return next(err);
  }
}

export async function createClueConnection(req, res, next) {
  try {
    const { evidence_a_id, evidence_b_id, user_label = '' } = req.body ?? {};

    if (!isValidUuid(evidence_a_id) || !isValidUuid(evidence_b_id)) {
      throw createHttpError(
        400,
        'INVALID_EVIDENCE_ID',
        'Valid evidence_a_id and evidence_b_id UUIDs are required',
      );
    }

    if (evidence_a_id === evidence_b_id) {
      throw createHttpError(
        400,
        'DUPLICATE_EVIDENCE_ID',
        'Cannot connect an evidence item to itself',
      );
    }

    if (typeof user_label !== 'string') {
      throw createHttpError(400, 'INVALID_LABEL', 'user_label must be a string');
    }

    const supabase = getSupabaseAdmin();
    const investigation = await loadOwnedInvestigation(
      supabase,
      req.params.id,
      req.user.id,
      req.sandbox,
    );

    // Ensure both evidence items belong to this investigation's case
    const { data: evidenceRows, error: evidenceError } = await supabase
      .from('evidence')
      .select('id')
      .eq('case_id', investigation.case_id)
      .in('id', [evidence_a_id, evidence_b_id]);

    if (evidenceError) {
      throw evidenceError;
    }

    if (!evidenceRows || evidenceRows.length !== 2) {
      throw createHttpError(
        403,
        'CROSS_CASE_FORBIDDEN',
        'Both evidence items must belong to this investigation case',
      );
    }

    const { data, error } = await supabase
      .from('clue_connections')
      .insert({
        investigation_id: investigation.id,
        evidence_a_id,
        evidence_b_id,
        user_label: user_label.trim(),
      })
      .select('id, investigation_id, evidence_a_id, evidence_b_id, user_label, created_at')
      .single();

    if (error) {
      throw error;
    }

    const { signal } = await evaluateConnectionSignal(supabase, {
      caseId: investigation.case_id,
      evidenceAId: evidence_a_id,
      evidenceBId: evidence_b_id,
    });

    return res.status(201).json({ connection: { ...data, signal }, signal });
  } catch (err) {
    return next(err);
  }
}

export async function deleteClueConnection(req, res, next) {
  try {
    const { connectionId } = req.params;

    if (!isValidUuid(connectionId)) {
      throw createHttpError(404, 'CONNECTION_NOT_FOUND', 'Clue connection not found');
    }

    const supabase = getSupabaseAdmin();
    const investigation = await loadOwnedInvestigation(supabase, req.params.id, req.user.id);

    const { data, error } = await supabase
      .from('clue_connections')
      .delete()
      .eq('id', connectionId)
      .eq('investigation_id', investigation.id)
      .select('id')
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      throw createHttpError(404, 'CONNECTION_NOT_FOUND', 'Clue connection not found');
    }

    return res.status(200).json({ deleted: true, id: data.id });
  } catch (err) {
    return next(err);
  }
}

const ALLOWED_EVENT_TYPES = new Set([
  'case_started',
  'evidence_viewed',
  'evidence_marked_relevant',
  'clue_connected',
  'hint_requested',
  'mode_switched_2d_3d',
  'hypothesis_snapshot',
  'verdict_submitted',
]);

export async function recordInvestigationEvent(req, res, next) {
  try {
    const { event_type, payload = {} } = req.body ?? {};
    const cleanType = typeof event_type === 'string' ? event_type.trim() : '';

    if (!ALLOWED_EVENT_TYPES.has(cleanType)) {
      throw createHttpError(400, 'INVALID_EVENT_TYPE', 'Unsupported telemetry event_type');
    }

    const safePayload =
      payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};

    const supabase = getSupabaseAdmin();
    const investigation = await loadOwnedInvestigation(supabase, req.params.id, req.user.id);

    const { error } = await supabase.from('investigation_events').insert({
      investigation_id: investigation.id,
      event_type: cleanType,
      payload: safePayload,
    });

    if (error) throw error;

    return res.status(202).json({ recorded: true });
  } catch (err) {
    return next(err);
  }
}

export async function getInvestigationAnnotations(req, res, next) {
  try {
    const supabase = getSupabaseAdmin();
    const investigation = await loadOwnedInvestigation(supabase, req.params.id, req.user.id);

    const { data, error } = await supabase
      .from('evidence_annotations')
      .select('id, investigation_id, evidence_id, annotation_text, is_key_clue, updated_at')
      .eq('investigation_id', investigation.id);

    if (error) throw error;

    return res.status(200).json({ annotations: data ?? [] });
  } catch (err) {
    return next(err);
  }
}

export async function upsertEvidenceAnnotation(req, res, next) {
  try {
    const { evidenceId } = req.params;
    if (!isValidUuid(evidenceId)) {
      throw createHttpError(400, 'INVALID_EVIDENCE_ID', 'Valid evidenceId UUID is required');
    }

    const { annotation_text = '', is_key_clue = false } = req.body ?? {};
    if (typeof annotation_text !== 'string') {
      throw createHttpError(400, 'INVALID_ANNOTATION', 'annotation_text must be a string');
    }

    const supabase = getSupabaseAdmin();
    const investigation = await loadOwnedInvestigation(
      supabase,
      req.params.id,
      req.user.id,
      req.sandbox,
    );

    const { data: evRow, error: evError } = await supabase
      .from('evidence')
      .select('id')
      .eq('id', evidenceId)
      .eq('case_id', investigation.case_id)
      .maybeSingle();

    if (evError) throw evError;
    if (!evRow) {
      throw createHttpError(403, 'CROSS_CASE_FORBIDDEN', 'Evidence item does not belong to this case');
    }

    const { data, error } = await supabase
      .from('evidence_annotations')
      .upsert(
        {
          investigation_id: investigation.id,
          evidence_id: evidenceId,
          annotation_text: annotation_text.slice(0, 500),
          is_key_clue: Boolean(is_key_clue),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'investigation_id,evidence_id' },
      )
      .select('id, investigation_id, evidence_id, annotation_text, is_key_clue, updated_at')
      .single();

    if (error) throw error;

    return res.status(200).json({ annotation: data });
  } catch (err) {
    return next(err);
  }
}
