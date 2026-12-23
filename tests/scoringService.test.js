import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateVerdict } from '../backend/src/services/scoringService.js';

const KEY_EVIDENCE_IDS = [
  '10000000-0000-4000-8001-000000000001',
  '10000000-0000-4000-8001-000000000002',
  '10000000-0000-4000-8001-000000000003',
  '10000000-0000-4000-8001-000000000004',
  '10000000-0000-4000-8001-000000000005',
];

// Matches the seeded rubric for "The Missing Exhibition Artifact"
const EXHIBITION_RUBRIC = [
  {
    criterion: 'verdict_accuracy',
    weight: 40,
    expected_signals: [
      'marcus hale',
      'relocated',
      'climate vault',
      'b1-c',
      'humidity',
      'not stolen',
      'authorized',
    ],
    private_answer_data: {
      expected_conclusion:
        'Conservator Marcus Hale relocated the astrolabe to Climate Vault B1-C under Work Order #CW-884 due to a Wing B humidity spike.',
    },
  },
  {
    criterion: 'evidence_synthesis',
    weight: 35,
    expected_signals: [
      '20:14',
      '20:19',
      'cw-884',
      'freight elevator',
      'temp-climate',
      'white archival cotton gloves',
      'zero forced entry',
    ],
    private_answer_data: {
      key_evidence_ids: KEY_EVIDENCE_IDS,
    },
  },
  {
    criterion: 'logical_exclusion',
    weight: 25,
    expected_signals: [
      'elena vance',
      'priya nair',
      'no outbound parcels',
      'no broken glass',
      'printer outage',
      'firmware maintenance',
    ],
    private_answer_data: {},
  },
];

test('Strong submission: scores >= 80 with non-empty strengths', () => {
  const result = evaluateVerdict({
    verdict:
      'The Meridian Brass Astrolabe was not stolen; Conservator Marcus Hale relocated it via authorized access to Climate Vault B1-C due to humidity.',
    explanation:
      'At 20:14 Marcus Hale entered Wing B and at 20:19 opened Display Case B with an authorized key under urgent Work Order CW-884. There was zero forced entry, no broken glass, and white archival cotton gloves were left behind. The freight elevator went down to Basement B1 where the TEMP-CLIMATE crate was moved, while no outbound parcels left the dock. A printer outage and firmware maintenance explain the missing logs, ruling out Elena Vance and Priya Nair.',
    selectedEvidenceIds: KEY_EVIDENCE_IDS,
    rubricRows: EXHIBITION_RUBRIC,
  });

  assert.ok(result.totalScore >= 80, `Expected score >= 80, got ${result.totalScore}`);
  assert.ok(result.feedback.strengths.length > 0, 'Expected non-empty strengths');
  assert.equal(result.missedEvidenceIds.length, 0);
});

test('Partial submission: scores mid-range with missed-evidence callouts', () => {
  const result = evaluateVerdict({
    verdict: 'Marcus Hale relocated the artifact to the climate vault because of humidity.',
    explanation:
      'The access log shows Marcus Hale entered Wing B and moved the astrolabe under Work Order CW-884, so it was not stolen.',
    selectedEvidenceIds: [KEY_EVIDENCE_IDS[0], KEY_EVIDENCE_IDS[3]],
    rubricRows: EXHIBITION_RUBRIC,
  });

  assert.ok(
    result.totalScore >= 40 && result.totalScore < 80,
    `Expected mid-range score [40, 80), got ${result.totalScore}`,
  );
  assert.ok(result.missedEvidenceIds.length > 0, 'Expected missed evidence IDs');
  assert.ok(
    result.feedback.improvements.some((msg) => msg.toLowerCase().includes('missing')),
    'Expected missed-evidence callout in improvements',
  );
});

test('Weak / empty-reasoning submission: scores low with transparent feedback', () => {
  const result = evaluateVerdict({
    verdict: 'It was stolen.',
    explanation: 'Someone took it.',
    selectedEvidenceIds: [],
    rubricRows: EXHIBITION_RUBRIC,
  });

  assert.ok(result.totalScore < 40, `Expected low score < 40, got ${result.totalScore}`);
  assert.ok(result.feedback.summary.length > 0, 'Expected transparent summary feedback');
  assert.ok(result.feedback.improvements.length > 0, 'Expected actionable improvements');
});

test('Determinism: repeated evaluations on identical input return identical scores', () => {
  const input = {
    verdict: 'Marcus Hale relocated the astrolabe to B1-C.',
    explanation: 'Humidity spike triggered Work Order CW-884 at 20:14 with zero forced entry.',
    selectedEvidenceIds: [KEY_EVIDENCE_IDS[0], KEY_EVIDENCE_IDS[3]],
    rubricRows: EXHIBITION_RUBRIC,
  };

  const first = evaluateVerdict(input);
  const second = evaluateVerdict(input);
  const third = evaluateVerdict(input);

  assert.deepEqual(first, second);
  assert.deepEqual(second, third);
});
