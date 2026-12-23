import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { sendMentorMessage } from '../services/api.js';
import { useVoiceMentor } from '../hooks/useVoiceMentor.js';
import { useLanguage } from '../hooks/useLanguage.js';
import { soundEngine } from '../utils/soundEngine.js';

const MAX_HINT_LEVEL = 3;

export default function MentorChat({
  investigationId,
  initialMessages = [],
  viewedCount = 0,
  totalEvidence = 0,
  relevantCount = 0,
  connectionCount = 0,
  activeEvidenceId = null,
  assistMode = 'standard',
  variant = 'dock',
  onThinkingChange,
  onMessagesChange,
  onSendMessage,
  onClose,
}) {
  const { t } = useLanguage();
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [readAloud, setReadAloud] = useState(false);
  const [offlineGuideMode, setOfflineGuideMode] = useState(() =>
    initialMessages.some((item) => item?.model === 'fallback-rubric-hint'),
  );
  const [hintLevel, setHintLevel] = useState(() =>
    initialMessages.reduce((max, item) => Math.max(max, Number(item?.hint_level) || 0), 0),
  );

  const {
    isListening,
    isSupported: isVoiceSupported,
    isSpeechSupported,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  } = useVoiceMentor({
    onTranscript: (transcript) => {
      setInput((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
    },
  });

  const endRef = useRef(null);

  useEffect(() => {
    setMessages(initialMessages);
    setOfflineGuideMode(initialMessages.some((item) => item?.model === 'fallback-rubric-hint'));
    setHintLevel(
      initialMessages.reduce((max, item) => Math.max(max, Number(item?.hint_level) || 0), 0),
    );
  }, [initialMessages, investigationId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function dispatchMessage({ messageText = '', requestHint = false }) {
    if (!investigationId || sending) return;
    setError('');
    setSending(true);
    onThinkingChange?.(true);

    try {
      const res = onSendMessage
        ? await onSendMessage({
            investigationId,
            message: messageText,
            requestHint,
            activeEvidenceId,
          })
        : await sendMentorMessage({
            investigationId,
            message: messageText,
            requestHint,
            activeEvidenceId,
            assistMode,
          });

      const appended = [res?.userMessage, res?.mentorMessage].filter(Boolean);
      if (appended.length > 0) {
        soundEngine.play('mentor');
        if (readAloud && res?.mentorMessage?.message) {
          speakText(res.mentorMessage.message);
        }
        setMessages((prev) => {
          const next = [...prev, ...appended];
          onMessagesChange?.(next);
          return next;
        });
      }

      if (typeof res?.hintLevel === 'number') {
        setHintLevel(res.hintLevel);
      }

      if (res?.fallbackUsed || res?.isFallback || res?.mentorMessage?.model === 'fallback-rubric-hint') {
        setOfflineGuideMode(true);
      } else if (res?.mentorMessage?.model) {
        setOfflineGuideMode(false);
      }

      if (!requestHint) {
        setInput('');
      }
    } catch (err) {
      setError(
        err.message ?? 'The mentor could not respond right now. Your investigation is unaffected.',
      );
    } finally {
      setSending(false);
      onThinkingChange?.(false);
    }
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    dispatchMessage({ messageText: trimmed, requestHint: false });
  }

  function handleRequestHint() {
    if (sending) return;
    dispatchMessage({
      messageText: '',
      requestHint: true,
    });
  }

  const nextHintLabel =
    hintLevel >= MAX_HINT_LEVEL
      ? `Hint Level ${hintLevel}/${MAX_HINT_LEVEL} (Max)`
      : `Request Hint (Level ${hintLevel + 1}/${MAX_HINT_LEVEL})`;

  const isHologram = variant === 'hologram';

  return (
    <div
      className={
        isHologram
          ? 'relative flex h-[480px] w-full flex-col overflow-hidden rounded-xl border border-cyan-400/40 bg-obsidian/90 shadow-[0_0_30px_-8px_rgba(34,211,238,0.35)] backdrop-blur-md'
          : 'dossier-card sticky top-20 flex h-[600px] flex-col overflow-hidden'
      }
    >
      {isHologram && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent"
        />
      )}
      {/* Header */}
      <div className="flex items-center justify-between border-b border-dossier-border px-4 py-3">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-7 w-7 items-center justify-center rounded-lg border ${
              isHologram
                ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-300'
                : 'border-amber-dossier/40 bg-amber-dossier/10 text-amber-glow'
            }`}
          >
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-dossier-text">
              {t('mentor.title')}
            </h2>
            <p className="font-mono text-[10px] text-dossier-dim">
              {isHologram ? 'HOLOGRAPHIC TERMINAL' : t('mentor.mode')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isSpeechSupported && (
            <button
              type="button"
              onClick={() => {
                if (readAloud) {
                  stopSpeaking();
                  setReadAloud(false);
                } else {
                  setReadAloud(true);
                }
              }}
              aria-label={readAloud ? 'Disable read mentor replies aloud' : 'Read mentor replies aloud'}
              title={readAloud ? 'Read Aloud: On' : 'Read Aloud: Off'}
              className={`inline-flex h-6 w-6 items-center justify-center rounded border transition-colors ${
                readAloud
                  ? 'border-amber-dossier/50 bg-amber-dossier/15 text-amber-glow'
                  : 'border-dossier-border text-dossier-dim hover:text-dossier-text'
              }`}
            >
              {readAloud ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
          )}
          {offlineGuideMode && (
            <span className="rounded-full border border-amber-dossier/40 bg-amber-dossier/10 px-2 py-0.5 font-mono text-[10px] font-medium text-amber-glow">
              Offline Guide Mode
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full border border-dossier-border bg-obsidian px-2.5 py-0.5 font-mono text-[10px] text-amber-glow">
            <ShieldCheck className="h-3 w-3" />
            HINT {hintLevel}/{MAX_HINT_LEVEL}
          </span>
          {isHologram && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded border border-dossier-border text-dossier-muted hover:text-dossier-text"
              aria-label="Close holographic mentor"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Telemetry Strip */}
      <div className="grid grid-cols-3 border-b border-dossier-border bg-obsidian/60 px-3 py-2 text-center font-mono text-[10px]">
        <div>
          <span className="text-dossier-dim">VIEWED </span>
          <span className="text-dossier-text">
            {viewedCount}/{totalEvidence}
          </span>
        </div>
        <div>
          <span className="text-dossier-dim">KEY </span>
          <span className="text-amber-glow">{relevantCount}</span>
        </div>
        <div>
          <span className="text-dossier-dim">LINKS </span>
          <span className="text-amber-glow">{connectionCount}</span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="rounded-lg border border-dashed border-dossier-border bg-obsidian/70 p-4 text-xs leading-relaxed text-dossier-muted">
            <p className="font-semibold text-dossier-text">Need a reasoning check?</p>
            <p className="mt-1.5">
              Share your current theory or click{' '}
              <span className="font-mono text-amber-glow">Request Hint</span> below. I will guide
              your thinking without spoiling the verdict.
            </p>
          </div>
        ) : (
          messages.map((item) => {
            const isUser = item.role === 'user';
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    isUser
                      ? 'border border-amber-dossier/30 bg-amber-dossier/15 text-dossier-text'
                      : 'border border-dossier-border bg-obsidian text-dossier-text'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{item.message}</p>
                </div>
                <span className="mt-1 px-1 font-mono text-[9px] uppercase tracking-wider text-dossier-dim">
                  {isUser
                    ? 'You'
                    : item.model === 'fallback-rubric-hint'
                      ? 'Curated Hint'
                      : 'Mentor'}
                  {Number(item.hint_level) > 0 && !isUser ? ` • L${item.hint_level}` : ''}
                </span>
              </motion.div>
            );
          })
        )}

        {sending && (
          <div className="flex items-center gap-2 rounded-xl border border-dossier-border bg-obsidian px-3.5 py-2.5 text-xs text-dossier-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-glow" />
            <span>Reviewing the dossier...</span>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="mx-3 mb-2 flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Controls */}
      <div className="space-y-2.5 border-t border-dossier-border bg-obsidian/70 p-3">
        <button
          type="button"
          onClick={handleRequestHint}
          disabled={sending || !investigationId || assistMode === 'expert'}
          title={
            assistMode === 'expert'
              ? 'Hints are disabled in Expert Challenge Run mode'
              : 'Request a progressive Socratic hint'
          }
          className="btn-secondary w-full justify-center py-2 text-xs text-amber-glow hover:border-amber-dossier/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          {assistMode === 'expert' ? 'Hints Disabled (Expert Mode)' : nextHintLabel}
        </button>

        <form onSubmit={handleFormSubmit} className="flex items-center gap-2">
          {isVoiceSupported && (
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              disabled={sending || !investigationId}
              aria-label={isListening ? 'Stop voice input' : 'Speak to AI Mentor'}
              title={isListening ? 'Listening... click to stop' : 'Speak question'}
              className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-all disabled:opacity-50 ${
                isListening
                  ? 'animate-pulse border-amber-glow bg-amber-dossier/20 text-amber-glow ring-2 ring-amber-glow/50'
                  : 'border-dossier-border bg-obsidian text-dossier-muted hover:border-dossier-borderHover hover:text-dossier-text'
              }`}
            >
              {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            </button>
          )}
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            placeholder={t('mentor.placeholder')}
            disabled={sending || !investigationId}
            className="min-w-0 flex-1 rounded-lg border border-dossier-border bg-obsidian px-3 py-2 text-xs text-dossier-text placeholder:text-dossier-dim focus:border-amber-dossier focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={sending || !input.trim() || !investigationId}
            className="btn-primary shrink-0 px-3 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Send message to mentor"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
