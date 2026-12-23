import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import express from '../backend/node_modules/express/index.js';
import { __setSupabaseAdminForTest } from '../backend/src/config/supabase.js';
import caseRoutes from '../backend/src/routes/caseRoutes.js';
import investigationRoutes from '../backend/src/routes/investigationRoutes.js';
import adminCaseRoutes from '../backend/src/routes/adminCaseRoutes.js';
import { getAdminSystemStatus } from '../backend/src/controllers/adminSystemController.js';
import { generateTaskCompletion } from '../backend/src/services/openRouterService.js';
import analyticsRoutes from '../backend/src/routes/analyticsRoutes.js';
import { requireAuth } from '../backend/src/middleware/auth.js';
import { requireAdmin } from '../backend/src/middleware/adminAuth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BACKEND_DIR = path.resolve(__dirname, '../backend');

function createMockSupabase() {
  const CASE_ID = '10000000-0000-4000-8000-000000000001';
  const COMPLETED_INV_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const NONEXISTENT_INV_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

  const cases = [
    {
      id: CASE_ID,
      title: 'The Missing Exhibition Artifact',
      category: 'Logical Mystery',
      difficulty: 'Beginner',
      briefing: 'Meridian Brass Astrolabe went missing from Display Case B.',
      objective: 'Determine who removed it.',
      status: 'published',
      created_at: '2026-01-01T00:00:00.000Z',
    },
  ];

  const investigations = new Map([
    [
      COMPLETED_INV_ID,
      {
        id: COMPLETED_INV_ID,
        user_id: 'user-1',
        case_id: CASE_ID,
        status: 'completed',
      },
    ],
  ]);

  const submissions = new Map([
    [
      COMPLETED_INV_ID,
      {
        id: 'sub-1',
        investigation_id: COMPLETED_INV_ID,
        verdict: 'Marcus Hale relocated it.',
      },
    ],
  ]);

  function makeQuery(table) {
    const state = { filters: {}, singleMode: null };

    const execute = async () => {
      if (table === 'cases') {
        let rows = [...cases];
        if (state.filters.id) rows = rows.filter((r) => r.id === state.filters.id);
        if (state.filters.status) rows = rows.filter((r) => r.status === state.filters.status);
        if (state.singleMode === 'maybeSingle') return { data: rows[0] ?? null, error: null };
        if (state.singleMode === 'single') return { data: rows[0] ?? null, error: null };
        return { data: rows, error: null };
      }

      if (table === 'investigations') {
        const inv = investigations.get(state.filters.id) ?? null;
        if (state.filters.id === NONEXISTENT_INV_ID) return { data: null, error: null };
        return { data: inv, error: null };
      }

      if (table === 'submissions') {
        const sub = submissions.get(state.filters.investigation_id) ?? null;
        return { data: sub, error: null };
      }

      if (table === 'profiles') {
        const role = state.filters.id === 'admin-1' ? 'admin' : 'investigator';
        return { data: { id: state.filters.id, role }, error: null };
      }

      return { data: null, error: null };
    };

    const builder = {
      select() {
        return builder;
      },
      eq(col, val) {
        state.filters[col] = val;
        return builder;
      },
      ilike() {
        return builder;
      },
      order() {
        return builder;
      },
      maybeSingle() {
        state.singleMode = 'maybeSingle';
        return execute();
      },
      single() {
        state.singleMode = 'single';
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
        if (token === 'valid-test-token') {
          return { data: { user: { id: 'user-1', email: 'analyst@example.com' } }, error: null };
        }
        if (token === 'admin-test-token') {
          return { data: { user: { id: 'admin-1', email: 'admin@example.com' } }, error: null };
        }
        return { data: { user: null }, error: new Error('Invalid token') };
      },
    },
    from(table) {
      return makeQuery(table);
    },
  };
}

async function waitForHealth(baseUrl) {
  for (let i = 0; i < 25; i++) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // retry until server listens
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Backend server failed to start within timeout');
}

test('Live server: /api/health returns 200 and protected routes return 401 without auth', async (t) => {
  const port = 5055;
  const baseUrl = `http://127.0.0.1:${port}`;
  const serverProc = spawn('node', ['src/server.js'], {
    cwd: BACKEND_DIR,
    env: { ...process.env, PORT: String(port), NODE_ENV: 'test' },
    stdio: 'ignore',
  });

  t.after(() => {
    serverProc.kill();
  });

  await waitForHealth(baseUrl);

  // 1. Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, 'ok');
  assert.equal(healthJson.service, 'case-zero-api');

  // 2. Unauthenticated protected routes -> 401
  const invRes = await fetch(`${baseUrl}/api/investigations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ caseId: '10000000-0000-4000-8000-000000000001' }),
  });
  assert.equal(invRes.status, 401);

  const mentorRes = await fetch(`${baseUrl}/api/mentor/message`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      investigationId: '10000000-0000-4000-8000-000000000001',
      message: 'help',
    }),
  });
  assert.equal(mentorRes.status, 401);

  const analyticsRes = await fetch(`${baseUrl}/api/analytics/skills`);
  assert.equal(analyticsRes.status, 401);
});

test('Case & verdict security: no private rubric leakage, 404 on invalid/missing ID, 409 on duplicate submit', async (t) => {
  __setSupabaseAdminForTest(createMockSupabase());

  const app = express();
  app.use(express.json());
  app.use('/api/cases', caseRoutes);
  app.use('/api/investigations', investigationRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.get('/api/admin/system-status', requireAuth, requireAdmin, getAdminSystemStatus);
  app.use('/api/admin/cases', adminCaseRoutes);
  app.use((err, _req, res, _next) => {
    res.status(err.statusCode || 500).json({
      error: { code: err.code || 'ERROR', message: err.message },
    });
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });

  t.after(() => {
    __setSupabaseAdminForTest(null);
    server.close();
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  // 1. Public case routes exclude private rubric / clue link fields
  const listRes = await fetch(`${baseUrl}/api/cases`);
  assert.equal(listRes.status, 200);
  const listText = await listRes.text();
  for (const forbidden of ['case_rubrics', 'private_answer_data', 'case_clue_links']) {
    assert.ok(!listText.includes(forbidden), `GET /api/cases leaked ${forbidden}`);
  }

  const detailRes = await fetch(`${baseUrl}/api/cases/10000000-0000-4000-8000-000000000001`);
  assert.equal(detailRes.status, 200);
  const detailText = await detailRes.text();
  for (const forbidden of ['case_rubrics', 'private_answer_data', 'case_clue_links']) {
    assert.ok(!detailText.includes(forbidden), `GET /api/cases/:caseId leaked ${forbidden}`);
  }

  // 2. Verdict on invalid or non-existent investigation ID -> 404
  const invalidSubmit = await fetch(`${baseUrl}/api/investigations/not-a-uuid/submit`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer valid-test-token',
    },
    body: JSON.stringify({
      verdict: 'Marcus Hale relocated it.',
      explanation: 'Authorized Work Order CW-884 explains the movement cleanly.',
    }),
  });
  assert.equal(invalidSubmit.status, 404);

  const missingSubmit = await fetch(
    `${baseUrl}/api/investigations/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb/submit`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-test-token',
      },
      body: JSON.stringify({
        verdict: 'Marcus Hale relocated it.',
        explanation: 'Authorized Work Order CW-884 explains the movement cleanly.',
      }),
    },
  );
  assert.equal(missingSubmit.status, 404);

  // 3. Duplicate submission on completed investigation -> 409 Conflict
  const duplicateSubmit = await fetch(
    `${baseUrl}/api/investigations/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/submit`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-test-token',
      },
      body: JSON.stringify({
        verdict: 'Marcus Hale relocated it.',
        explanation: 'Authorized Work Order CW-884 explains the movement cleanly.',
      }),
    },
  );
  assert.equal(duplicateSubmit.status, 409);
  const dupJson = await duplicateSubmit.json();
  assert.equal(dupJson.error?.code, 'ALREADY_SUBMITTED');

  // 4. Admin Studio guard: non-admin receives 403 ADMIN_REQUIRED
  const nonAdminRes = await fetch(`${baseUrl}/api/admin/cases`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer valid-test-token',
    },
    body: JSON.stringify({}),
  });
  assert.equal(nonAdminRes.status, 403);
  const nonAdminJson = await nonAdminRes.json();
  assert.equal(nonAdminJson.error?.code, 'ADMIN_REQUIRED');

  const nonAdminGenRes = await fetch(`${baseUrl}/api/admin/cases/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer valid-test-token',
    },
    body: JSON.stringify({ topic: 'Test topic' }),
  });
  assert.equal(nonAdminGenRes.status, 403);
  const nonAdminGenJson = await nonAdminGenRes.json();
  assert.equal(nonAdminGenJson.error?.code, 'ADMIN_REQUIRED');

  const nonAdminStatusRes = await fetch(`${baseUrl}/api/admin/system-status`, {
    headers: { Authorization: 'Bearer valid-test-token' },
  });
  assert.equal(nonAdminStatusRes.status, 403);
  const nonAdminStatusJson = await nonAdminStatusRes.json();
  assert.equal(nonAdminStatusJson.error?.code, 'ADMIN_REQUIRED');

  // 5. Admin system-status handler returns secret-free snapshot
  let statusCode = 0;
  let statusBody = null;
  await getAdminSystemStatus(
    {},
    {
      status(code) {
        statusCode = code;
        return this;
      },
      json(payload) {
        statusBody = payload;
        return this;
      },
    },
  );
  assert.equal(statusCode, 200);
  assert.equal(statusBody?.server?.status, 'ok');
  const serialized = JSON.stringify(statusBody);
  assert.ok(!serialized.includes('OPENROUTER_API_KEY'));
  assert.ok(!serialized.includes('sk-or-'));

  // 6. Leaderboard on invalid case UUID returns 404
  const badLeaderboardRes = await fetch(`${baseUrl}/api/analytics/leaderboard/not-a-uuid`, {
    headers: { Authorization: 'Bearer valid-test-token' },
  });
  assert.equal(badLeaderboardRes.status, 404);
});

test('MOCK_AI=true returns deterministic mock-local replies without OpenRouter keys', async (t) => {
  const prevMock = process.env.MOCK_AI;
  process.env.MOCK_AI = 'true';
  t.after(() => {
    if (prevMock === undefined) delete process.env.MOCK_AI;
    else process.env.MOCK_AI = prevMock;
  });

  const mentorRes = await generateTaskCompletion({
    task: 'mentor',
    messages: [
      { role: 'system', content: 'You are a Socratic mentor.' },
      { role: 'user', content: 'Help me inspect the logs.' },
    ],
  });
  assert.equal(mentorRes.model, 'mock-local');
  assert.equal(mentorRes.usedFallbackModel, false);
  assert.ok(mentorRes.content.length > 10);
});
