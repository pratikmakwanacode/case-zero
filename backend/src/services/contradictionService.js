/**
 * Server-side deterministic check comparing a newly created clue connection
 * against private `case_clue_links`. Never exposes `relationship_type` or
 * solution text — returns only `{ signal: 'interesting_link' | 'recorded' }`.
 */
export async function evaluateConnectionSignal(
  supabase,
  { caseId, evidenceAId, evidenceBId },
) {
  if (!supabase || !caseId || !evidenceAId || !evidenceBId) {
    return { signal: 'recorded' };
  }

  try {
    const { data, error } = await supabase
      .from('case_clue_links')
      .select('id, source_evidence_id, target_evidence_id')
      .eq('case_id', caseId);

    if (error || !Array.isArray(data)) {
      return { signal: 'recorded' };
    }

    const hit = data.some(
      (link) =>
        (link.source_evidence_id === evidenceAId && link.target_evidence_id === evidenceBId) ||
        (link.source_evidence_id === evidenceBId && link.target_evidence_id === evidenceAId),
    );

    return { signal: hit ? 'interesting_link' : 'recorded' };
  } catch {
    return { signal: 'recorded' };
  }
}
