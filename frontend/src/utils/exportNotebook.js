function toSlug(title = 'dossier') {
  const clean = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return clean || 'dossier';
}

function triggerBlobDownload(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function sanitizeCaseForExport(caseData = {}) {
  return {
    id: caseData?.id ?? null,
    title: caseData?.title ?? 'Untitled Case',
    category: caseData?.category ?? 'Investigation',
    difficulty: caseData?.difficulty ?? 'Unknown',
    briefing: caseData?.briefing ?? '',
    objective: caseData?.objective ?? '',
  };
}

function sanitizeConnections(connections = []) {
  return (Array.isArray(connections) ? connections : []).map((conn) => ({
    id: conn.id ?? null,
    evidence_a_id: conn.evidence_a_id ?? null,
    evidence_b_id: conn.evidence_b_id ?? null,
    user_label: conn.user_label ?? '',
    created_at: conn.created_at ?? null,
  }));
}

function sanitizeMentorHistory(mentorHistory = []) {
  return (Array.isArray(mentorHistory) ? mentorHistory : []).map((msg) => ({
    role: msg.role ?? 'assistant',
    message: msg.message ?? '',
    hint_level: msg.hint_level ?? 0,
    is_fallback: Boolean(msg.is_fallback),
    created_at: msg.created_at ?? null,
  }));
}

/**
 * Exports the learner's investigation notebook as a readable Markdown (.md) file.
 * Never includes private rubric fields, canonical solutions, or answer keys.
 */
export function exportAsMarkdown(
  caseData,
  notes = '',
  hypotheses = [],
  connections = [],
  mentorHistory = [],
  evidence = [],
) {
  const safeCase = sanitizeCaseForExport(caseData);
  const safeConnections = sanitizeConnections(connections);
  const safeMentor = sanitizeMentorHistory(mentorHistory);
  const safeHypotheses = Array.isArray(hypotheses) ? hypotheses : [];
  const evidenceMap = new Map(
    (Array.isArray(evidence) ? evidence : []).map((ev, idx) => [
      ev.id,
      `EV-${String(ev.display_order || idx + 1).padStart(2, '0')} (${ev.title})`,
    ]),
  );

  const lines = [
    `# CASE ZERO — Investigation Notebook`,
    ``,
    `**Case:** ${safeCase.title}`,
    `**Category:** ${safeCase.category} | **Difficulty:** ${safeCase.difficulty}`,
    `**Exported:** ${new Date().toISOString()}`,
    ``,
    `---`,
    ``,
    `## Case Briefing`,
    safeCase.briefing || '_No briefing recorded._',
    ``,
    `### Objective`,
    safeCase.objective || '_No objective recorded._',
    ``,
    `---`,
    ``,
    `## Working Notes`,
    notes?.trim() ? notes.trim() : '_No working notes recorded yet._',
    ``,
  ];

  lines.push(`## Hypothesis Snapshots (${safeHypotheses.length})`);
  if (safeHypotheses.length === 0) {
    lines.push(`_No hypothesis snapshots saved._`, ``);
  } else {
    safeHypotheses.forEach((snap, idx) => {
      const ts = snap.timestamp ? new Date(snap.timestamp).toLocaleString() : 'Recorded';
      lines.push(
        `${idx + 1}. **[${ts}]** *(Evidence viewed: ${snap.evidenceCount ?? 0})* — ${snap.text}`,
      );
    });
    lines.push(``);
  }

  lines.push(`## Clue Board Connections (${safeConnections.length})`);
  if (safeConnections.length === 0) {
    lines.push(`_No clue connections recorded._`, ``);
  } else {
    safeConnections.forEach((conn, idx) => {
      const labelA = evidenceMap.get(conn.evidence_a_id) ?? conn.evidence_a_id;
      const labelB = evidenceMap.get(conn.evidence_b_id) ?? conn.evidence_b_id;
      lines.push(
        `${idx + 1}. **${labelA}** ↔ **${labelB}** — _${conn.user_label || 'Linked'}_`,
      );
    });
    lines.push(``);
  }

  lines.push(`## AI Mentor Log (${safeMentor.length})`);
  if (safeMentor.length === 0) {
    lines.push(`_No mentor interactions recorded._`, ``);
  } else {
    safeMentor.forEach((msg) => {
      const speaker = msg.role === 'user' ? 'Investigator' : `AI Mentor (Hint Level ${msg.hint_level})`;
      lines.push(`- **${speaker}:** ${msg.message}`);
    });
    lines.push(``);
  }

  const filename = `case-zero-${toSlug(safeCase.title)}-notes.md`;
  triggerBlobDownload(lines.join('\n'), filename, 'text/markdown;charset=utf-8');
  return filename;
}

/**
 * Exports the learner's investigation notebook as structured JSON (.json).
 * Never includes private rubric fields, canonical solutions, or answer keys.
 */
export function exportAsJSON(
  caseData,
  notes = '',
  hypotheses = [],
  connections = [],
  mentorHistory = [],
) {
  const safeCase = sanitizeCaseForExport(caseData);
  const payload = {
    platform: 'CASE ZERO',
    exported_at: new Date().toISOString(),
    case: safeCase,
    notes: String(notes ?? ''),
    hypothesis_snapshots: Array.isArray(hypotheses) ? hypotheses : [],
    clue_connections: sanitizeConnections(connections),
    mentor_history: sanitizeMentorHistory(mentorHistory),
  };

  const filename = `case-zero-${toSlug(safeCase.title)}-data.json`;
  triggerBlobDownload(
    JSON.stringify(payload, null, 2),
    filename,
    'application/json;charset=utf-8',
  );
  return filename;
}
