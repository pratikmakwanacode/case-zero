import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '../dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');

const MAIN_GZIP_BUDGET_KB = 350;
const FORBIDDEN_SECRETS = ['OPENROUTER_API_KEY', 'SUPABASE_SERVICE_ROLE_KEY'];

if (!fs.existsSync(ASSETS_DIR)) {
  console.error('ERROR: dist/assets not found. Run `npm run build` first.');
  process.exit(1);
}

const files = fs
  .readdirSync(ASSETS_DIR)
  .filter((name) => name.endsWith('.js') || name.endsWith('.css'))
  .sort();

console.log('\n=== CASE ZERO Production Bundle Audit ===');
console.log('File                                         Raw (KB)   Gzip (KB)');
console.log('------------------------------------------------------------------');

let mainEntryGzipKb = 0;
let hasLazy3DChunk = false;
const secretHits = [];

for (const fileName of files) {
  const fullPath = path.join(ASSETS_DIR, fileName);
  const content = fs.readFileSync(fullPath);
  const rawKb = content.length / 1024;
  const gzipKb = zlib.gzipSync(content).length / 1024;

  if (fileName.startsWith('index-') && fileName.endsWith('.js')) {
    mainEntryGzipKb = gzipKb;
  }
  if (fileName.includes('InvestigationScene') && fileName.endsWith('.js')) {
    hasLazy3DChunk = true;
  }

  const text = content.toString('utf8');
  for (const secret of FORBIDDEN_SECRETS) {
    if (text.includes(secret)) {
      secretHits.push({ fileName, secret });
    }
  }

  const paddedName = fileName.padEnd(44, ' ');
  console.log(`${paddedName} ${rawKb.toFixed(2).padStart(8, ' ')}   ${gzipKb.toFixed(2).padStart(9, ' ')}`);
}

console.log('------------------------------------------------------------------');

let failed = false;

if (!hasLazy3DChunk) {
  console.error('FAIL: 3D InvestigationScene chunk is not code-split into a separate lazy chunk.');
  failed = true;
} else {
  console.log('PASS: 3D InvestigationScene / Three.js is code-split into a lazy chunk.');
}

if (mainEntryGzipKb === 0 || mainEntryGzipKb > MAIN_GZIP_BUDGET_KB) {
  console.error(
    `FAIL: Main entry chunk (${mainEntryGzipKb.toFixed(2)} KB gzip) exceeds ${MAIN_GZIP_BUDGET_KB} KB budget.`,
  );
  failed = true;
} else {
  console.log(
    `PASS: Main entry chunk (${mainEntryGzipKb.toFixed(2)} KB gzip) is under ${MAIN_GZIP_BUDGET_KB} KB budget.`,
  );
}

if (secretHits.length > 0) {
  console.error('FAIL: Forbidden server secrets detected in dist:', secretHits);
  failed = true;
} else {
  console.log('PASS: Zero server-only secret identifiers found in dist/assets.');
}

if (failed) {
  process.exit(1);
}

console.log('=== Bundle Audit Passed ===\n');
