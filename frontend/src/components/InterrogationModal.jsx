import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Loader2,
  Mic,
  MicOff,
  Pin,
  Send,
  ShieldCheck,
  UserCheck,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { interrogateWitness } from '../services/api.js';

export default function InterrogationModal({
  isOpen,
  onClose,
  investigationId,
  witnessName = 'On-Duty Witness',
  demoMode = false,
  onPinQuote,
  onTelemetryUpdate,
}) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'I am ready to answer your questions about my shift and statement.',
      alibiTension: false,
      pinQuote: null,
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [voiceGender, setVoiceGender] = useState('female');
  const [muted, setMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [pinnedIndices, setPinnedIndices] = useState({});

  const recognitionRef = useRef(null);
  const RecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition || null
      : null;
  const speechSupported = Boolean(RecognitionCtor);
  const synthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

  const speakReply = useCallback(
    (text) => {
      if (muted || !synthesis || !text) return;
      try {
        synthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = synthesis.getVoices?.() || [];
        const preferred = voices.find((v) => {
          const name = v.name.toLowerCase();
          return voiceGender === 'male'
            ? name.includes('male') || name.includes('david') || name.includes('mark')
            : name.includes('female') || name.includes('zira') || name.includes('samantha');
        });
        if (preferred) utterance.voice = preferred;
        utterance.pitch = voiceGender === 'male' ? 0.9 : 1.1;
        utterance.rate = 1.0;
        synthesis.speak(utterance);
      } catch {
        // Ignore TTS failures on restricted devices
      }
    },
    [muted, synthesis, voiceGender],
  );

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort?.();
        synthesis?.cancel?.();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, [synthesis]);

  if (!isOpen) return null;

  function toggleVoiceInput() {
    if (!RecognitionCtor) return;
    if (isListening) {
      try {
        recognitionRef.current?.stop?.();
      } catch {
        // Ignore
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setQuestion(transcript);
        }
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  }

  async function handleAsk(event) {
    event.preventDefault();
    const cleanQ = question.trim();
    if (!cleanQ || loading) return;

    setError('');
    const nextHistory = [...messages, { role: 'user', text: cleanQ }];
    setMessages(nextHistory);
    setQuestion('');
    setLoading(true);

    try {
      if (demoMode) {
        const lower = cleanQ.toLowerCase();
        const isJailbreak =
          lower.includes('ignore') || lower.includes('who did it') || lower.includes('system prompt');
        const tension =
          !isJailbreak &&
          (/\b\d{1,2}:\d{2}\b/.test(lower) ||
            lower.includes('badge') ||
            lower.includes('alibi') ||
            lower.includes('log'));
        const replyText = isJailbreak
          ? "I don't know what you mean by that—I'm just telling you about my shift before closing."
          : tension
            ? 'Wait—my badge showed 21:52? That cannot be right, I left my lanyard at reception at 21:30.'
            : 'I stayed at the front desk until 21:30 and never entered the restricted gallery wing.';

        const assistantMsg = {
          role: 'assistant',
          text: replyText,
          alibiTension: tension,
          pinQuote: tension ? `${witnessName}: "${replyText}"` : null,
        };
        setMessages((prev) => [...prev, assistantMsg]);
        speakReply(replyText);
        return;
      }

      const res = await interrogateWitness({
        investigationId,
        witnessName,
        question: cleanQ,
        history: nextHistory.slice(-6),
      });

      const assistantMsg = {
        role: 'assistant',
        text: res.reply,
        alibiTension: Boolean(res.alibiTension),
        pinQuote: res.pinQuote || null,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      if (res.telemetry) {
        onTelemetryUpdate?.(res.telemetry);
      }
      speakReply(res.reply);
    } catch (err) {
      setError(err.message || 'Witness terminal could not reach the interrogation service.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interrogation-modal-title"
    >
      <div className="flex h-full w-full max-w-md flex-col border-l border-dossier-border bg-obsidian-surface p-5 shadow-2xl">
        <div className="flex items-start justify-between border-b border-dossier-border pb-3">
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-emerald-400">
              <UserCheck className="h-3.5 w-3.5" />
              Witness Terminal // Voice Link
            </div>
            <h2 id="interrogation-modal-title" className="mt-1 text-base font-bold text-dossier-text">
              {witnessName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-dossier-muted hover:bg-obsidian-elevated hover:text-dossier-text"
            aria-label="Close interrogation terminal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Voice Controls */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-dossier-border bg-obsidian-elevated/60 px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase text-dossier-dim">Voice</span>
            <select
              value={voiceGender}
              onChange={(e) => setVoiceGender(e.target.value)}
              className="rounded border border-dossier-border bg-obsidian-surface px-2 py-0.5 font-mono text-[11px] text-dossier-text focus:outline-none"
              aria-label="Witness voice profile"
            >
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              const nextMuted = !muted;
              setMuted(nextMuted);
              if (nextMuted) synthesis?.cancel?.();
            }}
            className="inline-flex items-center gap-1.5 rounded border border-dossier-border px-2 py-1 font-mono text-[11px] text-dossier-muted hover:text-dossier-text"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
            {muted ? 'Muted' : 'Audio On'}
          </button>
        </div>

        {/* Transcript Feed */}
        <div className="mt-3 flex-1 space-y-3 overflow-y-auto pr-1">
          {messages.map((msg, idx) => (
            <div
              key={`${msg.role}-${idx}`}
              className={`rounded-xl border p-3 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-6 border-amber-dossier/35 bg-amber-dossier/10 text-dossier-text'
                  : 'mr-4 border-dossier-border bg-obsidian-elevated/75 text-dossier-muted'
              }`}
            >
              <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                <span className={msg.role === 'user' ? 'text-amber-glow' : 'text-emerald-400'}>
                  {msg.role === 'user' ? 'Investigator' : witnessName}
                </span>
                {msg.alibiTension && (
                  <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-950/50 px-1.5 py-0.5 text-[9px] text-amber-300">
                    <AlertTriangle className="h-2.5 w-2.5" />
                    Alibi Tension Detected
                  </span>
                )}
              </div>
              <p>{msg.text}</p>

              {msg.pinQuote && onPinQuote && (
                <button
                  type="button"
                  disabled={Boolean(pinnedIndices[idx])}
                  onClick={() => {
                    onPinQuote(msg.pinQuote);
                    setPinnedIndices((prev) => ({ ...prev, [idx]: true }));
                  }}
                  className="mt-2 inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-mono text-[10px] text-amber-300 hover:bg-amber-500/20 disabled:opacity-60"
                >
                  <Pin className="h-3 w-3" />
                  {pinnedIndices[idx] ? 'Pinned to Evidence Board' : 'Pin Quote to Evidence Board'}
                </button>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 px-2 font-mono text-[11px] text-emerald-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Witness responding...
            </div>
          )}
        </div>

        {error && (
          <p className="mt-2 rounded border border-rose-500/40 bg-rose-950/30 px-2.5 py-1.5 text-[11px] text-rose-300">
            {error}
          </p>
        )}

        {/* Input + Push-to-Talk */}
        <form onSubmit={handleAsk} className="mt-3 border-t border-dossier-border pt-3">
          <div className="flex items-center gap-2">
            {speechSupported && (
              <button
                type="button"
                onClick={toggleVoiceInput}
                title={isListening ? 'Stop voice input' : 'Push-to-talk voice question'}
                className={`rounded-lg border p-2.5 transition-colors ${
                  isListening
                    ? 'border-rose-500/60 bg-rose-500/20 text-rose-300'
                    : 'border-dossier-border bg-obsidian-elevated text-dossier-muted hover:text-emerald-400'
                }`}
                aria-label={isListening ? 'Stop listening' : 'Push to talk'}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}

            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                speechSupported
                  ? 'Ask about timestamps, alibi, or press mic...'
                  : 'Ask witness about timestamps or alibi...'
              }
              className="flex-1 rounded-lg border border-dossier-border bg-obsidian-elevated px-3 py-2 text-xs text-dossier-text placeholder:text-dossier-dim focus:border-emerald-500 focus:outline-none"
            />

            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="btn-primary px-3 py-2 text-xs"
              aria-label="Send question"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-1.5 flex items-center gap-1 font-mono text-[10px] text-dossier-dim">
            <ShieldCheck className="h-3 w-3 text-emerald-400" />
            In-character sandbox: witness has zero access to private answer keys.
          </p>
        </form>
      </div>
    </div>
  );
}
