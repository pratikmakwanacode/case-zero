import { useCallback, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient.js';

/**
 * Lightweight Supabase Realtime Broadcast hook for 2-4 teammate co-op
 * Evidence Board sync (positions, yarn links, and cursor presence) with zero DB spam.
 */
export function useCoopBoard(roomId) {
  const [peers, setPeers] = useState([]);
  const [connected, setConnected] = useState(false);
  const channelRef = useRef(null);

  useEffect(() => {
    if (!roomId || !isSupabaseConfigured || !supabase) {
      setConnected(false);
      return undefined;
    }

    const channel = supabase.channel(`coop-board-${roomId}`, {
      config: { presence: { key: `analyst-${Math.random().toString(36).slice(2, 6)}` } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        setPeers(Object.keys(state));
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnected(true);
          channel.track({ joined_at: new Date().toISOString() }).catch(() => {});
        }
      });

    channelRef.current = channel;
    return () => {
      setConnected(false);
      supabase.removeChannel(channel).catch(() => {});
      channelRef.current = null;
    };
  }, [roomId]);

  const broadcastEvent = useCallback((event, payload) => {
    if (!channelRef.current) return;
    channelRef.current
      .send({
        type: 'broadcast',
        event,
        payload,
      })
      .catch(() => {});
  }, []);

  return {
    connected,
    peerCount: peers.length,
    broadcastEvent,
  };
}
