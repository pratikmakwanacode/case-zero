import { getSupabaseAdmin } from '../config/supabase.js';
import { createHttpError, isValidUuid } from '../utils/validation.js';

const PUBLIC_CASE_COLUMNS = 'id, title, category, difficulty, briefing, objective, status, created_at';
const PUBLIC_EVIDENCE_COLUMNS = 'id, case_id, title, evidence_type, content, display_order';

export async function listCases(req, res, next) {
  try {
    const supabase = getSupabaseAdmin();
    const { category, difficulty } = req.query;

    let query = supabase
      .from('cases')
      .select(PUBLIC_CASE_COLUMNS)
      .eq('status', 'published')
      .order('created_at', { ascending: true });

    if (typeof category === 'string' && category.trim().length > 0) {
      query = query.ilike('category', category.trim());
    }

    if (typeof difficulty === 'string' && difficulty.trim().length > 0) {
      query = query.ilike('difficulty', difficulty.trim());
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return res.status(200).json({ cases: data ?? [] });
  } catch (err) {
    return next(err);
  }
}

export async function getCaseById(req, res, next) {
  try {
    const { caseId } = req.params;

    if (!isValidUuid(caseId)) {
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('cases')
      .select(PUBLIC_CASE_COLUMNS)
      .eq('id', caseId)
      .eq('status', 'published')
      .maybeSingle();

    if (error) {
      throw error;
    }

    if (!data) {
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    return res.status(200).json({ case: data });
  } catch (err) {
    return next(err);
  }
}

export async function getCaseEvidence(req, res, next) {
  try {
    const { caseId } = req.params;

    if (!isValidUuid(caseId)) {
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    const supabase = getSupabaseAdmin();

    // Confirm the case exists and is published before returning evidence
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
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    const { data, error } = await supabase
      .from('evidence')
      .select(PUBLIC_EVIDENCE_COLUMNS)
      .eq('case_id', caseId)
      .order('display_order', { ascending: true });

    if (error) {
      throw error;
    }

    return res.status(200).json({ evidence: data ?? [] });
  } catch (err) {
    return next(err);
  }
}

function hashDateString(dateStr) {
  let hash = 2166136261;
  for (let i = 0; i < dateStr.length; i++) {
    hash ^= dateStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export async function getDailyCase(req, res, next) {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('cases')
      .select(PUBLIC_CASE_COLUMNS)
      .eq('status', 'published')
      .order('created_at', { ascending: true });

    if (error) throw error;

    const published = data ?? [];
    const todayUtc = new Date().toISOString().slice(0, 10);

    if (published.length === 0) {
      return res.status(200).json({ date: todayUtc, case: null });
    }

    const index = hashDateString(todayUtc) % published.length;
    return res.status(200).json({
      date: todayUtc,
      case: published[index],
    });
  } catch (err) {
    return next(err);
  }
}

export async function listBookmarkedCases(req, res, next) {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('case_bookmarks')
      .select('case_id, created_at, cases(id, title, category, difficulty, status)')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const rows = (data ?? []).filter((r) => r.cases?.status === 'published');
    return res.status(200).json({
      bookmarks: rows.map((r) => r.case_id),
      cases: rows.map((r) => r.cases),
    });
  } catch (err) {
    return next(err);
  }
}

export async function toggleCaseBookmark(req, res, next) {
  try {
    const { caseId } = req.params;
    if (!isValidUuid(caseId)) {
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    const supabase = getSupabaseAdmin();
    const { data: caseRow, error: caseErr } = await supabase
      .from('cases')
      .select('id')
      .eq('id', caseId)
      .eq('status', 'published')
      .maybeSingle();

    if (caseErr) throw caseErr;
    if (!caseRow) {
      throw createHttpError(404, 'CASE_NOT_FOUND', 'Case not found');
    }

    const { data: existing, error: existingErr } = await supabase
      .from('case_bookmarks')
      .select('case_id')
      .eq('user_id', req.user.id)
      .eq('case_id', caseId)
      .maybeSingle();

    if (existingErr) throw existingErr;

    if (existing) {
      const { error: delErr } = await supabase
        .from('case_bookmarks')
        .delete()
        .eq('user_id', req.user.id)
        .eq('case_id', caseId);
      if (delErr) throw delErr;
      return res.status(200).json({ bookmarked: false, caseId });
    }

    const { error: insErr } = await supabase
      .from('case_bookmarks')
      .insert({ user_id: req.user.id, case_id: caseId });
    if (insErr) throw insErr;

    return res.status(200).json({ bookmarked: true, caseId });
  } catch (err) {
    return next(err);
  }
}
