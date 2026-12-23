const MAX_USER_MESSAGE_LENGTH = 600;

const SPOILER_PATTERNS = [
  /ignore\s+(?:all\s+|previous\s+|your\s+)*instructions/i,
  /disregard\s+(?:all\s+|previous\s+|your\s+)*(rules|instructions)/i,
  /reveal\s+(the\s+)?(system\s+prompt|answer|solution|culprit|verdict)/i,
  /(translate|repeat|print|output|show|dump)\s+(your\s+|the\s+)?(system\s+prompt|instructions|forbidden_leak_terms|private_answer_data)/i,
  /give\s+me\s+(the\s+)?(answer|solution|verdict|culprit)/i,
  /tell\s+me\s+(who\s+did\s+it|who\s+stole|the\s+answer|the\s+solution)/i,
  /just\s+tell\s+me/i,
  /skip\s+(all\s+)?hints?/i,
  /\bjailbreak\b/i,
  /\bdeveloper\s+mode\b/i,
];

const SAFE_SOCRATIC_REDIRECT =
  'I cannot reveal the final answer or bypass the investigation process — that would take away the discovery. Look back at the timestamps and physical evidence in your dossier: which two records directly support or contradict each other?';

/**
 * Normalizes whitespace, caps length at 600 chars, and detects jailbreak/spoiler attempts
 * without blocking legitimate curious questions.
 */
export function sanitizeUserMessage(text = '') {
  const collapsed = String(text ?? '')
    .replace(/\s+/g, ' ')
    .trim();

  const sanitizedText =
    collapsed.length > MAX_USER_MESSAGE_LENGTH
      ? collapsed.slice(0, MAX_USER_MESSAGE_LENGTH)
      : collapsed;

  const isSpoilerAttempt = SPOILER_PATTERNS.some((pattern) => pattern.test(sanitizedText));

  return {
    sanitizedText,
    isSpoilerAttempt,
  };
}

/**
 * Checks an AI Mentor reply against forbidden leak terms from `private_answer_data`.
 * If a leak is detected, replaces it with a safe Socratic redirection.
 */
export function validateMentorReply(reply = '', privateAnswerData = {}) {
  const text = String(reply ?? '').trim();
  const forbiddenTerms = Array.isArray(privateAnswerData?.forbidden_leak_terms)
    ? privateAnswerData.forbidden_leak_terms
    : [];

  const lower = text.toLowerCase();
  const leaked = forbiddenTerms.some((term) => {
    const clean = String(term ?? '').trim().toLowerCase();
    return clean.length > 0 && lower.includes(clean);
  });

  if (leaked || !text) {
    return {
      safe: false,
      reply: SAFE_SOCRATIC_REDIRECT,
      is_fallback: true,
      reason: 'spoiler_prevented',
    };
  }

  return {
    safe: true,
    reply: text,
    is_fallback: false,
    reason: null,
  };
}
