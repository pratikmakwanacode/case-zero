import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateConnectionSignal } from '../backend/src/services/contradictionService.js';

function makeMockSupabase(links) {
  return {
    from() {
      return {
        select() {
          return this;
        },
        eq() {
          return Promise.resolve({ data: links, error: null });
        },
      };
    },
  };
}

test('evaluateConnectionSignal returns only interesting_link for matching pair without leaking rubric text', async () => {
  const supabase = makeMockSupabase([
    {
      id: 'link-1',
      source_evidence_id: 'ev-1',
      target_evidence_id: 'ev-4',
      relationship_type: 'secret_canonical_relationship',
    },
  ]);

  const forward = await evaluateConnectionSignal(supabase, {
    caseId: 'case-1',
    evidenceAId: 'ev-1',
    evidenceBId: 'ev-4',
  });
  assert.deepEqual(forward, { signal: 'interesting_link' });

  const reverse = await evaluateConnectionSignal(supabase, {
    caseId: 'case-1',
    evidenceAId: 'ev-4',
    evidenceBId: 'ev-1',
  });
  assert.deepEqual(reverse, { signal: 'interesting_link' });

  const nonMatch = await evaluateConnectionSignal(supabase, {
    caseId: 'case-1',
    evidenceAId: 'ev-1',
    evidenceBId: 'ev-3',
  });
  assert.deepEqual(nonMatch, { signal: 'recorded' });
});
