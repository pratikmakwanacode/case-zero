import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';

function readText(relPath) {
  const full = path.join(repoRoot, relPath);
  if (!fs.existsSync(full)) return null;
  return fs.readFileSync(full, 'utf8');
}

function scanDirectoryForTokens(dirRelPath, forbiddenTokens) {
  const startDir = path.join(repoRoot, dirRelPath);
  const hits = [];

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'scripts') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(js|jsx|ts|tsx|json|html|css|md)$/i.test(entry.name)) {
        const content = fs.readFileSync(full, 'utf8');
        for (const token of forbiddenTokens) {
          if (content.includes(token)) {
            hits.push({ file: path.relative(repoRoot, full), token });
          }
        }
      }
    }
  }

  walk(startDir);
  return hits;
}

const checks = [];

// 1. Prompt boundary & target sandbox existence + controller wiring
const promptBoundaryText = readText('backend/src/services/promptBoundary.js');
const targetSandboxText = readText('backend/src/middleware/targetSandbox.js');
const mentorControllerText = readText('backend/src/controllers/mentorController.js');
const investigationControllerText = readText('backend/src/controllers/investigationController.js');
const mentorRoutesText = readText('backend/src/routes/mentorRoutes.js');
const investigationRoutesText = readText('backend/src/routes/investigationRoutes.js');

checks.push({
  name: 'Prompt boundary exists and is wired into mentorController',
  ok: Boolean(
    promptBoundaryText &&
      mentorControllerText?.includes('promptBoundary.js') &&
      mentorControllerText?.includes('buildLockedSystemPrompt'),
  ),
});

checks.push({
  name: 'Target sandbox exists and is wired into investigation & mentor routes',
  ok: Boolean(
    targetSandboxText &&
      mentorRoutesText?.includes('requireInvestigationSandbox') &&
      investigationRoutesText?.includes('requireInvestigationSandbox') &&
      investigationControllerText?.includes('CROSS_CASE_FORBIDDEN'),
  ),
});

// 2. Docker compose hardening
const composeText = readText('docker-compose.yml') || '';
checks.push({
  name: 'docker-compose.yml enforces no-new-privileges, cap_drop, and read_only',
  ok:
    composeText.includes('no-new-privileges:true') &&
    composeText.includes('cap_drop:') &&
    composeText.includes('read_only: true'),
});

// 3. Vercel security headers
const vercelText = readText('frontend/vercel.json') || '';
checks.push({
  name: 'frontend/vercel.json enforces CSP, X-Frame-Options, nosniff, and Permissions-Policy',
  ok:
    vercelText.includes('Content-Security-Policy') &&
    vercelText.includes('X-Frame-Options') &&
    vercelText.includes('X-Content-Type-Options') &&
    vercelText.includes('Permissions-Policy'),
});

// 4. Zero server-only secrets inside frontend/
const secretHits = scanDirectoryForTokens('frontend', [
  'OPENROUTER_API_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
]);
checks.push({
  name: 'Zero server-only secret identifiers inside frontend/',
  ok: secretHits.length === 0,
  detail: secretHits.length > 0 ? JSON.stringify(secretHits) : undefined,
});

// 5. Tamper-evident audit logger & migration
const auditLogText = readText('backend/src/services/securityAuditLog.js');
const auditMigrationText = readText('database/migrations/010_security_audit_logs.sql');
checks.push({
  name: 'Tamper-evident securityAuditLog & RLS migration present',
  ok: Boolean(auditLogText && auditMigrationText?.includes('ENABLE ROW LEVEL SECURITY')),
});

console.log('\n=== CASE ZERO Zero-Trust Pre-Flight Verification ===');
let failed = 0;
for (const item of checks) {
  if (item.ok) {
    console.log(`${GREEN}[PASS]${RESET} ${item.name}`);
  } else {
    failed++;
    console.log(`${RED}[FAIL]${RESET} ${item.name}${item.detail ? ` (${item.detail})` : ''}`);
  }
}

if (failed > 0) {
  console.log(`\n${RED}Zero-Trust check failed (${failed} check(s) failed).${RESET}\n`);
  process.exit(1);
}

console.log(`\n${GREEN}All ${checks.length} Zero-Trust checks passed.${RESET}\n`);
process.exit(0);
