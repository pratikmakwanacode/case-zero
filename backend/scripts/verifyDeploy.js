const targetUrl = (process.env.TARGET_URL || 'http://localhost:5000').replace(/\/+$/, '');
const allowUnconfiguredDb = process.env.ALLOW_UNCONFIGURED_DB === 'true';

const FORBIDDEN_FIELDS = ['case_rubrics', 'private_answer_data', 'case_clue_links'];

async function runCheck(name, fn) {
  try {
    const detail = await fn();
    console.log(`PASS: ${name}${detail ? ` (${detail})` : ''}`);
    return true;
  } catch (err) {
    console.error(`FAIL: ${name} — ${err.message}`);
    return false;
  }
}

async function main() {
  console.log(`\n=== CASE ZERO Deployment Smoke Check: ${targetUrl} ===`);

  const results = [];

  // 1. Health check
  results.push(
    await runCheck('GET /api/health returns 200 and ok status', async () => {
      const res = await fetch(`${targetUrl}/api/health`);
      if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      const json = await res.json();
      if (json.status !== 'ok') throw new Error(`Expected status "ok", got "${json.status}"`);
      if (!allowUnconfiguredDb && json.db !== 'connected') {
        throw new Error(`Expected db "connected", got "${json.db}"`);
      }
      return `db=${json.db}`;
    }),
  );

  // 2. Public cases list (>= 3 published, zero leaked private fields)
  results.push(
    await runCheck('GET /api/cases returns >= 3 published cases with zero leaks', async () => {
      const res = await fetch(`${targetUrl}/api/cases`);
      if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      const raw = await res.text();
      for (const field of FORBIDDEN_FIELDS) {
        if (raw.includes(field)) throw new Error(`Leaked forbidden field: ${field}`);
      }
      const json = JSON.parse(raw);
      const count = Array.isArray(json.cases) ? json.cases.length : 0;
      if (count < 3) throw new Error(`Expected >= 3 cases, got ${count}`);
      return `${count} cases`;
    }),
  );

  // 3. Demo case endpoint
  results.push(
    await runCheck('GET /api/demo/case returns featured case without auth', async () => {
      const res = await fetch(`${targetUrl}/api/demo/case`);
      if (res.status !== 200) throw new Error(`Expected 200, got ${res.status}`);
      const json = await res.json();
      if (!json.case?.title) throw new Error('Missing demo case title');
      return json.case.title;
    }),
  );

  // 4. Unauthenticated POST /api/mentor/message -> 401
  results.push(
    await runCheck('Unauthenticated POST /api/mentor/message returns 401', async () => {
      const res = await fetch(`${targetUrl}/api/mentor/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ investigationId: '10000000-0000-4000-8000-000000000001', message: 'hi' }),
      });
      if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
      return '401 UNAUTHORIZED';
    }),
  );

  // 5. Unauthenticated GET /api/analytics/skills -> 401
  results.push(
    await runCheck('Unauthenticated GET /api/analytics/skills returns 401', async () => {
      const res = await fetch(`${targetUrl}/api/analytics/skills`);
      if (res.status !== 401) throw new Error(`Expected 401, got ${res.status}`);
      return '401 UNAUTHORIZED';
    }),
  );

  const allPassed = results.every(Boolean);
  console.log('=======================================================');
  if (!allPassed) {
    console.error('Deployment smoke verification FAILED.');
    process.exit(1);
  }
  console.log('All 5 deployment smoke checks PASSED.\n');
}

main();
