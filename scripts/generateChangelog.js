import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const outputPath = path.join(repoRoot, 'CHANGELOG.md');

function readRecentCommits() {
  try {
    const raw = execSync('git log --oneline -n 30', {
      cwd: repoRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return raw
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
  } catch (err) {
    console.warn(
      `[generateChangelog] Warning: git history unavailable (${err.message}). Writing baseline changelog.`,
    );
    return [];
  }
}

function groupCommits(lines) {
  const groups = {
    feat: [],
    fix: [],
    docs: [],
    chore: [],
    other: [],
  };

  for (const line of lines) {
    const spaceIdx = line.indexOf(' ');
    const hash = spaceIdx > 0 ? line.slice(0, spaceIdx) : '';
    const message = spaceIdx > 0 ? line.slice(spaceIdx + 1).trim() : line;
    const lower = message.toLowerCase();

    const entry = `- ${message} (\`${hash}\`)`;
    if (lower.startsWith('feat:') || lower.startsWith('feat(')) {
      groups.feat.push(entry);
    } else if (lower.startsWith('fix:') || lower.startsWith('fix(')) {
      groups.fix.push(entry);
    } else if (lower.startsWith('docs:') || lower.startsWith('docs(')) {
      groups.docs.push(entry);
    } else if (lower.startsWith('chore:') || lower.startsWith('chore(')) {
      groups.chore.push(entry);
    } else {
      groups.other.push(entry);
    }
  }

  return groups;
}

const releaseDate = new Date().toISOString().slice(0, 10);
const commits = readRecentCommits();
const grouped = groupCommits(commits);

const sections = [
  `# Changelog — CASE ZERO`,
  ``,
  `## Release Snapshot (${releaseDate} UTC)`,
  ``,
];

const LABELS = [
  ['feat', 'Features'],
  ['fix', 'Fixes'],
  ['docs', 'Documentation'],
  ['chore', 'Chores & Tooling'],
  ['other', 'Other Changes'],
];

let wroteAny = false;
for (const [key, title] of LABELS) {
  if (grouped[key].length > 0) {
    wroteAny = true;
    sections.push(`### ${title}`, ...grouped[key], ``);
  }
}

if (!wroteAny) {
  sections.push(
    `### Initial Release`,
    `- CASE ZERO 3D Mystery Investigation Platform baseline snapshot.`,
    ``,
  );
}

fs.writeFileSync(outputPath, sections.join('\n'), 'utf8');
console.log(`Generated CHANGELOG.md (${commits.length} commit(s) processed).`);
