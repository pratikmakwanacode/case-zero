import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..', '..');

const REQUIRED_BACKUP_FILES = [
  'database/schema.sql',
  'database/seed-cases.sql',
  'docs/DEMO_SCRIPT.md',
  'docs/DEMO_CONTINGENCY.md',
  'docs/JUDGE_ONE_PAGER.md',
  'frontend/vercel.json',
];

const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const RESET = '\x1b[0m';

console.log('\n=== CASE ZERO Demo-Day Backup & Readiness Check ===');

let missingCount = 0;

for (const relPath of REQUIRED_BACKUP_FILES) {
  const fullPath = path.join(repoRoot, relPath);
  const exists = fs.existsSync(fullPath);
  if (exists) {
    const sizeKb = (fs.statSync(fullPath).size / 1024).toFixed(1);
    console.log(`${GREEN}[PASS]${RESET} ${relPath} (${sizeKb} KB)`);
  } else {
    console.log(`${RED}[FAIL]${RESET} ${relPath} — missing`);
    missingCount++;
  }
}

if (missingCount > 0) {
  console.log(`\n${RED}Readiness check failed: ${missingCount} required file(s) missing.${RESET}\n`);
  process.exit(1);
}

console.log(`\n${GREEN}All ${REQUIRED_BACKUP_FILES.length} required backup & demo files verified.${RESET}\n`);
process.exit(0);
