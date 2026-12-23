import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');

const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
const version = `v${pkg.version || '1.0.0'}`;
const confirm = process.argv.includes('--confirm');

let hasGit = true;
let isDirty = false;

try {
  const statusOut = execSync('git status --porcelain', {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  isDirty = statusOut.length > 0;
} catch {
  hasGit = false;
}

console.log('\n=== CASE ZERO Release Tag Check ===');
console.log(`Target version: ${version}`);

if (!hasGit) {
  console.log('Git repository: not initialized (dry-run ready).');
  console.log(`Release command once git is initialized:\n  git tag -a ${version} -m "Release ${version}"`);
  process.exit(0);
}

if (isDirty) {
  console.log('Working tree: has uncommitted changes.');
  if (confirm) {
    console.error('Refusing to tag a dirty working tree. Commit or stash changes first.');
    process.exit(1);
  }
} else {
  console.log('Working tree: clean.');
}

const tagCmd = `git tag -a ${version} -m "Release ${version}"`;
if (confirm) {
  execSync(tagCmd, { cwd: repoRoot, stdio: 'inherit' });
  console.log(`Created release tag ${version}.`);
} else {
  console.log(`Dry-run mode. Run with --confirm to execute:\n  ${tagCmd}`);
}

process.exit(0);
