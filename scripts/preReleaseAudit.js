import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const REQUIRED_FILES = [
  'frontend/vercel.json',
  'database/schema.sql',
  'database/seed-cases.sql',
  'README.md',
];

const FORBIDDEN_FRONTEND_SECRETS = ['OPENROUTER_API_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];
const ALLOWED_LOCALHOST_FILES = new Set([
  'backend/src/server.js',
  'backend/src/services/openRouterService.js',
  'frontend/src/services/api.js',
  'frontend/src/App.jsx',
]);

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(js|jsx|ts|tsx|mjs)$/i.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

const issues = [];

// 1. Required release files
for (const rel of REQUIRED_FILES) {
  if (!fs.existsSync(path.join(ROOT_DIR, rel))) {
    issues.push(`${rel}:1 — Required release file is missing.`);
  }
}

// 2. Scan frontend/src and backend/src
const frontendFiles = walkFiles(path.join(ROOT_DIR, 'frontend/src'));
const backendFiles = walkFiles(path.join(ROOT_DIR, 'backend/src'));

for (const filePath of [...frontendFiles, ...backendFiles]) {
  const relPath = path.relative(ROOT_DIR, filePath).replace(/\\/g, '/');
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);

  lines.forEach((line, idx) => {
    const lineNum = idx + 1;

    if (/\b(TODO|FIXME)\b/.test(line)) {
      issues.push(`${relPath}:${lineNum} — Leftover TODO/FIXME comment.`);
    }

    // Stray console.log (allow structured JSON logger in backend/src/server.js)
    if (/console\.log\s*\(/.test(line) && relPath !== 'backend/src/server.js') {
      issues.push(`${relPath}:${lineNum} — Stray console.log statement.`);
    }

    // Hardcoded localhost URLs outside config defaults
    if (
      /http:\/\/localhost:(5000|5173)/.test(line) &&
      !ALLOWED_LOCALHOST_FILES.has(relPath)
    ) {
      issues.push(`${relPath}:${lineNum} — Hardcoded localhost URL outside config default.`);
    }

    // Forbidden secrets inside frontend/
    if (relPath.startsWith('frontend/')) {
      for (const secret of FORBIDDEN_FRONTEND_SECRETS) {
        if (line.includes(secret)) {
          issues.push(`${relPath}:${lineNum} — Forbidden secret reference "${secret}" in frontend/.`);
        }
      }
    }
  });
}

console.log('\n=== CASE ZERO Pre-Release Hygiene Audit ===');
console.log(`Scanned ${frontendFiles.length} frontend files and ${backendFiles.length} backend files.`);

if (issues.length > 0) {
  console.error(`FAILED with ${issues.length} issue(s):`);
  for (const issue of issues) {
    console.error(`  - ${issue}`);
  }
  process.exit(1);
}

console.log('PASS: Zero stray console.log, TODO/FIXME, hardcoded localhost URLs, or secret leaks.');
console.log('PASS: All required release files present.');
console.log('=== Audit Passed ===\n');
