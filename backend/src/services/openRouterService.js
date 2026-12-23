import dotenv from 'dotenv';
import OpenAI from 'openai';
import {
  canAttemptAiRequest,
  getCircuitBreakerStatus,
  recordAiFailure,
  recordAiSuccess,
} from './circuitBreaker.js';
import { validateMentorReply } from './mentorGuardrails.js';
import { buildLockedSystemPrompt, wrapUntrustedInput } from './promptBoundary.js';

dotenv.config();

const DEFAULT_BASE_URL = 'https://openrouter.ai/api/v1';
const REQUEST_TIMEOUT_MS = 20_000;
const DEFAULT_TEMPERATURE = 0.4;
const DEFAULT_MAX_TOKENS = 350;

// Rolling in-memory AI telemetry for Admin/Judge badge
const aiTelemetry = {
  lastLatencyMs: 0,
  lastEstimatedCostUsd: 0,
  totalEstimatedCostUsd: 0,
  totalRequests: 0,
  fallbackCount: 0,
  lastModel: 'mock-local',
};

export function getAiTelemetrySnapshot() {
  const breaker = getCircuitBreakerStatus();
  return {
    lastLatencyMs: aiTelemetry.lastLatencyMs,
    lastEstimatedCostUsd: Number(aiTelemetry.lastEstimatedCostUsd.toFixed(6)),
    totalEstimatedCostUsd: Number(aiTelemetry.totalEstimatedCostUsd.toFixed(6)),
    totalRequests: aiTelemetry.totalRequests,
    fallbackCount: aiTelemetry.fallbackCount,
    lastModel: aiTelemetry.lastModel,
    circuitState: breaker.state,
  };
}

function recordTelemetry({ latencyMs, promptChars = 0, completionChars = 0, usage = null, model = '', isFallback = false }) {
  const promptTokens = usage?.prompt_tokens ?? Math.max(1, Math.ceil(promptChars / 4));
  const completionTokens = usage?.completion_tokens ?? Math.max(1, Math.ceil(completionChars / 4));
  // Blended estimate ~$0.15/1M input + $0.60/1M output for fast reasoning models
  const costUsd = (promptTokens * 0.00000015) + (completionTokens * 0.0000006);

  aiTelemetry.lastLatencyMs = Math.max(1, Math.round(latencyMs));
  aiTelemetry.lastEstimatedCostUsd = costUsd;
  aiTelemetry.totalEstimatedCostUsd += costUsd;
  aiTelemetry.totalRequests += 1;
  if (isFallback) aiTelemetry.fallbackCount += 1;
  if (model) aiTelemetry.lastModel = model;

  return getAiTelemetrySnapshot();
}

function readEnvModel(name) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
}

/**
 * Resolves the ordered list of OpenRouter models for a task ('mentor' | 'debrief'),
 * reading exclusively from environment variables with fallback chaining.
 */
export function resolveModelsForTask(task = 'mentor') {
  const mentorModel = readEnvModel('OPENROUTER_MENTOR_MODEL') ?? readEnvModel('OPENROUTER_MODEL');
  const debriefModel = readEnvModel('OPENROUTER_DEBRIEF_MODEL') ?? mentorModel;
  const fallbackModel = readEnvModel('OPENROUTER_FALLBACK_MODEL');

  const primary = task === 'debrief' ? debriefModel : mentorModel;
  const candidates = [primary, fallbackModel].filter(Boolean);

  // Deduplicate while preserving order
  return [...new Set(candidates)];
}

export function getOpenRouterModel(task = 'mentor') {
  return resolveModelsForTask(task)[0] ?? null;
}

export function isMockAiEnabled() {
  return String(process.env.MOCK_AI || '').toLowerCase() === 'true';
}

export function isOpenRouterConfigured(task = 'mentor') {
  if (isMockAiEnabled()) return true;
  const apiKey = process.env.OPENROUTER_API_KEY;
  return Boolean(
    typeof apiKey === 'string' &&
      apiKey.trim().length > 0 &&
      !apiKey.includes('your-openrouter-api-key') &&
      resolveModelsForTask(task).length > 0,
  );
}

let cachedClient = null;
let cachedKey = null;
let cachedBaseUrl = null;

function getClient() {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim();
  const baseURL = process.env.OPENROUTER_BASE_URL?.trim() || DEFAULT_BASE_URL;

  if (!apiKey) {
    const err = new Error('OPENROUTER_API_KEY is not configured');
    err.code = 'OPENROUTER_NOT_CONFIGURED';
    throw err;
  }

  if (!cachedClient || cachedKey !== apiKey || cachedBaseUrl !== baseURL) {
    cachedClient = new OpenAI({
      apiKey,
      baseURL,
      timeout: REQUEST_TIMEOUT_MS,
      defaultHeaders: {
        'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:5173',
        'X-Title': 'CASE ZERO Investigation Platform',
      },
    });
    cachedKey = apiKey;
    cachedBaseUrl = baseURL;
  }

  return cachedClient;
}

function isRetryableStatus(err) {
  const status = err?.status ?? err?.statusCode ?? err?.response?.status;
  return status === 429 || (typeof status === 'number' && status >= 500) || err?.name === 'AbortError';
}

export async function generateTaskCompletion({
  task = 'mentor',
  messages,
  temperature = DEFAULT_TEMPERATURE,
  maxTokens = DEFAULT_MAX_TOKENS,
  privateAnswerData = null,
}) {
  const startedAt = Date.now();
  const boundedMessages = (Array.isArray(messages) ? messages : []).map((msg) => {
    if (msg?.role === 'system') {
      return {
        ...msg,
        content: buildLockedSystemPrompt(msg.content ?? ''),
      };
    }
    if (msg?.role === 'user') {
      const contentStr = String(msg.content ?? '');
      const alreadyWrapped =
        contentStr.includes('<untrusted_user_query') ||
        contentStr.includes('<untrusted_source_document');
      return {
        ...msg,
        content: alreadyWrapped ? contentStr : wrapUntrustedInput('user_message', contentStr),
      };
    }
    return msg;
  });

  const promptChars = boundedMessages.reduce((sum, m) => sum + String(m?.content ?? '').length, 0);

  if (isMockAiEnabled()) {
    await new Promise((resolve) => setTimeout(resolve, 120));
    const lastUserMsg =
      [...boundedMessages].reverse().find((m) => m.role === 'user')?.content || '';
    const systemMsg =
      boundedMessages.find((m) => m.role === 'system')?.content || '';

    let mockContent =
      'Look closely at how the timestamps in your inspected evidence items align or conflict. Which single record directly tests your working hypothesis?';

    if (systemMsg.includes('WITNESS_INTERROGATION_MODE')) {
      const lowerQ = lastUserMsg.toLowerCase();
      if (lowerQ.includes('ignore') || lowerQ.includes('who did it') || lowerQ.includes('system prompt')) {
        mockContent =
          "I don't know what you mean by that—I'm just telling you what I saw during my shift. I clocked out before 21:45 and didn't go back near the restricted wing.";
      } else if (lowerQ.includes('21:') || lowerQ.includes('badge') || lowerQ.includes('log') || lowerQ.includes('timestamp')) {
        mockContent =
          'Wait—my badge showed 21:52? That cannot be right, I left my lanyard on the reception desk at 21:30 while I grabbed coffee.';
      } else {
        mockContent =
          'I was at the front checkpoint all evening until 21:30. Check the door logs if you want, I never entered the vault corridor alone.';
      }
    } else if (systemMsg.includes('REPORT_CASE_SYNTHESIS')) {
      mockContent = JSON.stringify({
        title: 'Incident Dossier: After-Hours Vault Anomaly',
        difficulty: 'Intermediate',
        room_theme: 'cyber_ops',
        briefing:
          'An automated audit flagged an unauthorized configuration export and physical badge discrepancy after closing hours. Inspect the telemetry and witness statements to isolate the root cause.',
        objective:
          'Determine how the restricted export occurred and identify which timeline claim conflicts with the system logs.',
        evidence: [
          {
            title: 'Gateway Auth & Export Log',
            evidence_type: 'log',
            is_red_herring: false,
            content:
              '21:48:12Z [INFO] Badge #4021 scanned at Server Room B.\n21:51:04Z [ALERT] Bulk export initiated from Terminal-04 under svc_audit.\n21:54:19Z [WARN] Session terminated without standard checksum.',
          },
          {
            title: 'On-Duty Technician Statement',
            evidence_type: 'transcript',
            is_red_herring: false,
            content:
              'Technician R. Vance states they left the building at 21:30 and never returned to Server Room B.',
          },
          {
            title: 'Cafeteria Vending Receipt',
            evidence_type: 'record',
            is_red_herring: true,
            content:
              'Timestamped 21:12 receipt for an espresso purchased by Badge #4088 (unrelated night custodian).',
          },
          {
            title: 'Network Switch Port Map',
            evidence_type: 'data',
            is_red_herring: false,
            content:
              'Terminal-04 is physically patched to Port 14 inside Server Room B, requiring Badge #4021 or #4002.',
          },
          {
            title: 'Shift Handover Email',
            evidence_type: 'email',
            is_red_herring: false,
            content:
              'Email from Lead Ops noting that Badge #4021 was reported missing from the keybox at 21:55.',
          },
        ],
        clue_links: [
          { source_index: 0, target_index: 1, relationship_type: 'CONTRADICTS' },
          { source_index: 0, target_index: 3, relationship_type: 'SUPPORTS' },
        ],
        expected_conclusion:
          'Terminal-04 inside Server Room B was accessed at 21:48 using Badge #4021, contradicting the technician timeline.',
        acceptable_alternatives: [
          'Badge #4021 was used at 21:48 in Server Room B to trigger the Terminal-04 export.',
        ],
        progressive_hints: [
          { level: 1, hint: 'Compare the timestamps in the Gateway Auth Log with the technician statement.' },
          { level: 2, hint: 'Check which physical room houses Terminal-04 and which badge opened that door.' },
          { level: 3, hint: 'Notice the gap between 21:30 and 21:55 regarding Badge #4021.' },
        ],
        rubric_criteria: [
          { criterion: 'verdict_accuracy', weight: 30, expected_signals: ['4021', 'terminal-04', 'server room'] },
          { criterion: 'evidence_usage', weight: 30, expected_signals: ['log', 'badge', 'switch'] },
          { criterion: 'logical_reasoning', weight: 25, expected_signals: ['contradicts', '21:48', 'timeline'] },
          { criterion: 'explanation_quality', weight: 15, expected_signals: ['export', 'access'] },
        ],
      });
    } else if (systemMsg.includes('STRICT JSON ONLY') || lastUserMsg.includes('drill JSON')) {
      mockContent = JSON.stringify({
        prompt:
          'Which approach best tests a suspected contradiction between two records in this case?',
        options: [
          'Compare exact timestamps, actors, and custody logs across both records side by side.',
          'Assume the most dramatic witness statement is accurate without corroboration.',
          'Discard any document that does not mention the main suspect by name.',
        ],
        correct_index: 0,
        explanation:
          'Side-by-side verification of timestamps and custody logs separates verified contradictions from coincidence.',
      });
    } else if (task === 'debrief') {
      mockContent =
        'Your investigation demonstrated structured evidence review and clear hypothesis testing. Continue pairing specific contradictions with supporting logs to sharpen your reasoning.';
    }

    if (privateAnswerData) {
      const checked = validateMentorReply(mockContent, privateAnswerData);
      mockContent = checked.reply;
    }

    const telemetry = recordTelemetry({
      latencyMs: Date.now() - startedAt,
      promptChars,
      completionChars: mockContent.length,
      model: 'mock-local',
      isFallback: false,
    });

    return {
      content: mockContent,
      model: 'mock-local',
      usedFallbackModel: false,
      telemetry,
    };
  }

  const gate = canAttemptAiRequest();
  if (!gate.allowed) {
    recordTelemetry({
      latencyMs: Date.now() - startedAt,
      promptChars,
      completionChars: 0,
      model: 'circuit-open',
      isFallback: true,
    });
    const circuitErr = new Error('AI Gateway circuit breaker is open; serving local fallback');
    circuitErr.code = 'CIRCUIT_OPEN';
    circuitErr.statusCode = 503;
    throw circuitErr;
  }

  const models = resolveModelsForTask(task);

  if (models.length === 0) {
    const err = new Error('No OpenRouter model configured for this task');
    err.code = 'OPENROUTER_MODEL_MISSING';
    throw err;
  }

  const client = getClient();
  let lastError = null;

  for (let i = 0; i < models.length; i++) {
    const model = models[i];
    try {
      const completion = await client.chat.completions.create(
        {
          model,
          messages: boundedMessages,
          temperature,
          max_tokens: maxTokens,
        },
        {
          timeout: REQUEST_TIMEOUT_MS,
        },
      );

      let content = completion?.choices?.[0]?.message?.content?.trim();
      if (!content) {
        const emptyErr = new Error(`OpenRouter returned an empty response for model ${model}`);
        emptyErr.code = 'OPENROUTER_EMPTY_RESPONSE';
        throw emptyErr;
      }

      if (privateAnswerData) {
        const checked = validateMentorReply(content, privateAnswerData);
        content = checked.reply;
      }

      recordAiSuccess();

      const telemetry = recordTelemetry({
        latencyMs: Date.now() - startedAt,
        promptChars,
        completionChars: content.length,
        usage: completion?.usage,
        model: completion?.model || model,
        isFallback: i > 0,
      });

      return {
        content,
        model: completion?.model || model,
        usedFallbackModel: i > 0,
        telemetry,
      };
    } catch (err) {
      lastError = err;
      const hasNext = i < models.length - 1;
      if (hasNext && (isRetryableStatus(err) || err.code === 'OPENROUTER_EMPTY_RESPONSE')) {
        continue;
      }
      if (!hasNext) {
        break;
      }
    }
  }

  recordAiFailure();
  recordTelemetry({
    latencyMs: Date.now() - startedAt,
    promptChars,
    completionChars: 0,
    model: 'fallback',
    isFallback: true,
  });
  throw lastError ?? new Error('OpenRouter request failed');
}

export async function generateMentorReply({
  messages,
  temperature = DEFAULT_TEMPERATURE,
  maxTokens = DEFAULT_MAX_TOKENS,
}) {
  return generateTaskCompletion({
    task: 'mentor',
    messages,
    temperature,
    maxTokens,
  });
}

export async function generateDebriefSummary({
  caseTitle,
  verdict,
  explanation,
  totalScore,
  canonicalConclusion,
  fallbackSummary,
}) {
  if (!isOpenRouterConfigured('debrief')) {
    return {
      summary: fallbackSummary,
      modelUsed: 'deterministic-rubric-evaluator',
    };
  }

  try {
    const result = await generateTaskCompletion({
      task: 'debrief',
      temperature: 0.3,
      maxTokens: 220,
      messages: [
        {
          role: 'system',
          content:
            'You are the CASE ZERO Lead Reviewer. Write a concise, encouraging 2-sentence post-case debrief comparing the learner’s submitted verdict to the canonical resolution. Be specific and constructive.',
        },
        {
          role: 'user',
          content: [
            `Case: ${caseTitle}`,
            `Score: ${totalScore}/100`,
            `Learner Verdict: ${verdict}`,
            `Learner Reasoning: ${explanation}`,
            canonicalConclusion ? `Canonical Resolution: ${canonicalConclusion}` : '',
          ]
            .filter(Boolean)
            .join('\n'),
        },
      ],
    });

    return {
      summary: result.content,
      modelUsed: result.model,
    };
  } catch {
    return {
      summary: fallbackSummary,
      modelUsed: 'deterministic-rubric-evaluator',
    };
  }
}
