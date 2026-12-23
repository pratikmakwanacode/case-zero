import { useCallback, useState } from 'react';

const DEMO_STORAGE_KEY = 'cz_demo_sandbox_v1';

const DEMO_PROGRESSIVE_HINTS = {
  1: 'Compare the physical state of Display Case B (EV-02) with the keycard timestamps (EV-01). Does the scene look like a hurried break-in or careful handling? What clue stands out?',
  2: 'Look closely at who entered Wing B at 20:14 (EV-01) and compare that timestamp against Work Order #CW-884 (EV-04). Why would that person act urgently?',
  3: 'Follow the artifact downward instead of out the door: check the freight elevator at 20:38 (EV-03) and the TEMP-CLIMATE crate on Basement B1 (EV-05). What do those two records prove together?',
};

function readDemoState() {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeDemoState(state) {
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function useDemoMode() {
  const [state, setState] = useState(() => {
    const saved = readDemoState();
    return (
      saved ?? {
        note_text: '',
        clue_connections: [],
        mentor_interactions: [],
        hint_level: 0,
      }
    );
  });

  const updateState = useCallback((updater) => {
    setState((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      writeDemoState(next);
      return next;
    });
  }, []);

  const saveDemoNotes = useCallback(
    (noteText) => {
      updateState((prev) => ({ ...prev, note_text: noteText }));
    },
    [updateState],
  );

  const addDemoConnection = useCallback(
    ({ evidenceAId, evidenceBId, userLabel }) => {
      const newConn = {
        id: `demo-conn-${Date.now()}`,
        evidence_a_id: evidenceAId,
        evidence_b_id: evidenceBId,
        user_label: userLabel,
        created_at: new Date().toISOString(),
      };
      updateState((prev) => ({
        ...prev,
        clue_connections: [...prev.clue_connections, newConn],
      }));
      return newConn;
    },
    [updateState],
  );

  const removeDemoConnection = useCallback(
    (connectionId) => {
      updateState((prev) => ({
        ...prev,
        clue_connections: prev.clue_connections.filter((c) => c.id !== connectionId),
      }));
    },
    [updateState],
  );

  const sendDemoMentorMessage = useCallback(
    ({ message = '', requestHint = false }) => {
      const nextLevel = requestHint
        ? Math.min(3, (state.hint_level || 0) + 1)
        : state.hint_level || 0;

      const userMsg = {
        id: `demo-u-${Date.now()}`,
        role: 'user',
        message: message.trim() || `Requesting progressive hint level ${nextLevel}/3.`,
        hint_level: nextLevel,
        created_at: new Date().toISOString(),
      };

      const replyText = requestHint
        ? DEMO_PROGRESSIVE_HINTS[nextLevel]
        : nextLevel === 0
          ? 'Good observation! Check the timestamps in EV-01 alongside the condition of Display Case B in EV-02. Which detail rules out a break-in?'
          : DEMO_PROGRESSIVE_HINTS[nextLevel];

      const mentorMsg = {
        id: `demo-a-${Date.now() + 1}`,
        role: 'assistant',
        message: replyText,
        model: 'fallback-rubric-hint',
        hint_level: nextLevel,
        created_at: new Date().toISOString(),
      };

      updateState((prev) => ({
        ...prev,
        hint_level: nextLevel,
        mentor_interactions: [...prev.mentor_interactions, userMsg, mentorMsg],
      }));

      return {
        userMessage: userMsg,
        mentorMessage: mentorMsg,
        hintLevel: nextLevel,
        fallbackUsed: true,
      };
    },
    [state.hint_level, updateState],
  );

  return {
    demoState: state,
    saveDemoNotes,
    addDemoConnection,
    removeDemoConnection,
    sendDemoMentorMessage,
  };
}
