import assert from 'node:assert/strict';
import test from 'node:test';
import express from '../backend/node_modules/express/index.js';
import { __setSupabaseAdminForTest } from '../backend/src/config/supabase.js';
import { errorHandler, notFoundHandler } from '../backend/src/middleware/errorHandler.js';
import investigationRoutes from '../backend/src/routes/investigationRoutes.js';
import mentorRoutes from '../backend/src/routes/mentorRoutes.js';

function createResilienceMockSupabase() {
  const CASE_ID = '10000000-0000-4000-8000-000000000001';
  const INV_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  let submittedRow = null;
  let investigationStatus = 'active';
  let savedEvaluation = null;

  function makeBuilder(table) {
    const state = { filters: {}, insertData: null, updateData: null, isSingle: false };

    const execute = async () => {
      if (table === 'investigations') {
        if (state.updateData?.status) {
          investigationStatus = state.updateData.status;
        }
        if (state.filters.id === INV_ID) {
          return {
            data: {
              id: INV_ID,
              user_id: 'user-resilience',
              case_id: CASE_ID,
              status: investigationStatus,
              cases: {
                id: CASE_ID,
                title: 'The Missing Exhibition Artifact',
                category: 'Logical Mystery',
                difficulty: 'Beginner',
              },
            },
            error: null,
          };
        }
        return { data: null, error: null };
      }
      if (table === 'cases') {
        return {
          data: {
            id: CASE_ID,
            title: 'The Missing Exhibition Artifact',
            category: 'Logical Mystery',
            difficulty: 'Beginner',
            briefing: 'Briefing text.',
            objective: 'Objective text.',
          },
          error: null,
        };
      }
      if (table === 'evidence') {
        return { data: [], error: null };
      }
      if (table === 'investigation_notes') {
        return { data: { note_text: '' }, error: null };
      }
      if (table === 'mentor_interactions') {
        if (state.insertData) {
          return {
            data: {
              id: `msg-${Date.now()}-${Math.random()}`,
              ...state.insertData,
              created_at: new Date().toISOString(),
            },
            error: null,
          };
        }
        return { data: [], error: null };
      }
      if (table === 'case_rubrics') {
        return {
          data: [
            {
              criterion: 'verdict_accuracy',
              weight: 100,
              expected_signals: ['marcus hale'],
              private_answer_data: {
                expected_conclusion: 'Marcus Hale relocated it.',
                progressive_hints: [
                  { level: 1, hint: 'Check Display Case B and EV-01 timestamps carefully.' },
                ],
              },
            },
          ],
          error: null,
        };
      }
      if (table === 'submissions') {
        if (state.insertData) {
          if (submittedRow) {
            const dupErr = new Error('duplicate key value');
            dupErr.code = '23505';
            return { data: null, error: dupErr };
          }
          submittedRow = { id: 'sub-res-1', ...state.insertData, submitted_at: new Date().toISOString() };
          return { data: submittedRow, error: null };
        }
        return { data: submittedRow, error: null };
      }
      if (table === 'evaluations') {
        if (state.insertData) {
          savedEvaluation = {
            id: 'eval-res-1',
            ...state.insertData,
            criterion_scores: state.insertData.criterion_scores ?? {
              conclusion_quality: { score: 85 },
              evidence_usage: { score: 42 },
            },
          };
          return { data: savedEvaluation, error: null };
        }
        return {
          data: state.isSingle
            ? savedEvaluation ?? {
                total_score: 68,
                criterion_scores: {
                  conclusion_quality: { score: 85 },
                  evidence_usage: { score: 42 },
                },
              }
            : savedEvaluation
              ? [savedEvaluation]
              : [],
          error: null,
        };
      }
      return { data: [], error: null };
    };

    const builder = {
      select() {
        return builder;
      },
      insert(payload) {
        state.insertData = payload;
        return builder;
      },
      upsert() {
        return builder;
      },
      update(payload) {
        state.updateData = payload;
        return builder;
      },
      eq(col, val) {
        state.filters[col] = val;
        return builder;
      },
      in() {
        return builder;
      },
      order() {
        return builder;
      },
      maybeSingle() {
        state.isSingle = true;
        return execute();
      },
      single() {
        state.isSingle = true;
        return execute();
      },
      then(resolve, reject) {
        return execute().then(resolve, reject);
      },
    };
    return builder;
  }

  return {
    auth: {
      async getUser(token) {
        if (token === 'resilience-token') {
          return { data: { user: { id: 'user-resilience' } }, error: null };
        }
        return { data: { user: null }, error: new Error('bad token') };
      },
    },
    from(table) {
      return makeBuilder(table);
    },
  };
}

test('Resilience: mentor fallback activates cleanly, rate limit returns 429, and double-submit returns 409', async (t) => {
  __setSupabaseAdminForTest(createResilienceMockSupabase());

  const app = express();
  app.use(express.json());
  app.use('/api/mentor', mentorRoutes);
  app.use('/api/investigations', investigationRoutes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  t.after(() => {
    __setSupabaseAdminForTest(null);
    server.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const headers = {
    'Content-Type': 'application/json',
    Authorization: 'Bearer resilience-token',
  };

  // 1. Simulated OpenRouter unavailable/failure -> clean curated fallback hint
  const mentorRes = await fetch(`${baseUrl}/api/mentor/message`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      investigationId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
      requestHint: true,
    }),
  });
  assert.equal(mentorRes.status, 200);
  const mentorJson = await mentorRes.json();
  assert.equal(mentorJson.is_fallback, true);
  assert.equal(mentorJson.fallbackUsed, true);
  assert.ok(mentorJson.mentorMessage?.message?.length > 10);

  // 2. Rapid-fire mentor requests -> triggers 429 cleanly with Retry-After / RateLimit header
  let hit429 = false;
  let retryHeaderPresent = false;
  for (let i = 0; i < 18; i++) {
    const r = await fetch(`${baseUrl}/api/mentor/message`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        investigationId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
        message: `ping ${i}`,
      }),
    });
    if (r.status === 429) {
      hit429 = true;
      retryHeaderPresent = Boolean(r.headers.get('retry-after') || r.headers.get('ratelimit-reset'));
      break;
    }
  }
  assert.equal(hit429, true, 'Expected rapid-fire mentor requests to trigger HTTP 429');
  assert.equal(retryHeaderPresent, true, 'Expected Retry-After or RateLimit-Reset header on 429');

  // 3. Mini-drill rejects active (incomplete) investigation with 400
  const activeDrillRes = await fetch(
    `${baseUrl}/api/investigations/cccccccc-cccc-4ccc-8ccc-cccccccccccc/drill`,
    { method: 'POST', headers, body: JSON.stringify({}) },
  );
  assert.equal(activeDrillRes.status, 400);
  const activeDrillJson = await activeDrillRes.json();
  assert.equal(activeDrillJson.error?.code, 'INVESTIGATION_NOT_COMPLETED');

  // 4. Double-clicking verdict submit -> 201 first, 409 Conflict second
  const submitPayload = JSON.stringify({
    verdict: 'Marcus Hale relocated the artifact.',
    explanation: 'Work order CW-884 and keycard logs confirm an authorized transfer.',
    selected_evidence_ids: [],
  });

  const firstSubmit = await fetch(
    `${baseUrl}/api/investigations/cccccccc-cccc-4ccc-8ccc-cccccccccccc/submit`,
    { method: 'POST', headers, body: submitPayload },
  );
  assert.equal(firstSubmit.status, 201);

  const secondSubmit = await fetch(
    `${baseUrl}/api/investigations/cccccccc-cccc-4ccc-8ccc-cccccccccccc/submit`,
    { method: 'POST', headers, body: submitPayload },
  );
  assert.equal(secondSubmit.status, 409);
  const secondJson = await secondSubmit.json();
  assert.equal(secondJson.error?.code, 'ALREADY_SUBMITTED');

  // 5. Mini-drill on completed investigation returns fallback drill targeting lowest dimension
  const completedDrillRes = await fetch(
    `${baseUrl}/api/investigations/cccccccc-cccc-4ccc-8ccc-cccccccccccc/drill`,
    { method: 'POST', headers, body: JSON.stringify({}) },
  );
  assert.equal(completedDrillRes.status, 200);
  const completedDrillJson = await completedDrillRes.json();
  assert.equal(completedDrillJson.drill?.is_fallback, true);
  assert.equal(completedDrillJson.drill?.options?.length, 3);
  assert.ok(completedDrillJson.drill?.prompt?.length > 10);
});
