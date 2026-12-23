import { useCallback, useEffect, useRef, useState } from 'react';

export function useVoiceMentor({ onTranscript } = {}) {
  const RecognitionCtor =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition || null
      : null;
  const synthesis =
    typeof window !== 'undefined' && 'speechSynthesis' in window
      ? window.speechSynthesis
      : null;

  const isSupported = Boolean(RecognitionCtor);
  const isSpeechSupported = Boolean(synthesis);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // Ignore already stopped
    }
    setIsListening(false);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (!synthesis) return;
    try {
      synthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors
    }
    setIsSpeaking(false);
  }, [synthesis]);

  const startListening = useCallback(() => {
    if (!RecognitionCtor) return;

    stopSpeaking();

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (event) => {
        const transcript = event?.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          onTranscriptRef.current?.(transcript);
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  }, [RecognitionCtor, stopSpeaking]);

  const speakText = useCallback(
    (text) => {
      if (!synthesis || !text) return;
      try {
        synthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        synthesis.speak(utterance);
      } catch {
        setIsSpeaking(false);
      }
    },
    [synthesis],
  );

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort?.();
      } catch {
        // Ignore cleanup errors
      }
      if (synthesis) {
        try {
          synthesis.cancel();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [synthesis]);

  return {
    isListening,
    isSpeaking,
    isSupported,
    isSpeechSupported,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
