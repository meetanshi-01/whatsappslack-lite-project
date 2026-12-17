import { useCallback, useEffect, useRef, useState } from 'react';
import { createSession } from '../utils/e2ee.js';

export const LIVE_DURATIONS = [
  { id: '30m', label: '30 minutes', ms: 30 * 60 * 1000 },
  { id: '12h', label: '12 hours', ms: 12 * 60 * 60 * 1000 },
];

const UPDATE_EVERY_MS = 10000; // at most one encrypted update per share every 10 s

/**
 * Manages every live-location share of the signed-in user, across all chats.
 *
 * - one shared GPS watcher runs while at least one share is active
 * - each share expires on its own timer and can be stopped at any moment
 * - position updates and "stopped" notices are end-to-end encrypted like any message
 *
 * `shares` is keyed by the id of the chat message that started the share.
 * Status: 'active' | 'stopped' | 'expired'.
 */
export default function useLiveLocation({ userId, getConversation }) {
  const [shares, setShares] = useState({});
  const [error, setError] = useState('');

  const sharesRef = useRef({});
  sharesRef.current = shares;
  const watchRef = useRef(null);
  const timersRef = useRef(new Map());
  const sessionsRef = useRef(new Map());
  const lastSentRef = useRef(new Map());
  const seqRef = useRef(0);
  const getConversationRef = useRef(getConversation);
  getConversationRef.current = getConversation;

  const getSession = useCallback(
    (convId) => {
      if (!sessionsRef.current.has(convId)) {
        const conv = getConversationRef.current(convId);
        const peerIds = conv?.isGroup ? (conv.members || []).map((m) => m.id) : [convId];
        sessionsRef.current.set(convId, createSession(userId, { id: convId, peerIds }));
      }
      return sessionsRef.current.get(convId);
    },
    [userId]
  );

  /** Encrypt a live-location update (or stop notice) for the chat and hand it to the relay. */
  const pushUpdate = useCallback(
    async (share, patch = {}) => {
      try {
        const session = await getSession(share.convId);
        seqRef.current += 1;
        const envelopes = await session.send(
          {
            liveUpdate: {
              id: share.id,
              status: patch.status || 'active',
              latitude: share.coords.latitude,
              longitude: share.coords.longitude,
              accuracy: share.coords.accuracy,
              ts: new Date().toISOString(),
            },
          },
          `${share.id}-u${seqRef.current}`
        );
        await session.peerReceive(envelopes); // the other side can read it
      } catch {
        /* a lost update is replaced by the next one */
      }
    },
    [getSession]
  );

  const stopWatchIfIdle = useCallback(() => {
    const anyActive = Object.values(sharesRef.current).some((s) => s.status === 'active');
    if (!anyActive && watchRef.current !== null) {
      navigator.geolocation?.clearWatch(watchRef.current);
      watchRef.current = null;
    }
  }, []);

  const finish = useCallback(
    (id, status) => {
      const share = sharesRef.current[id];
      if (!share || share.status !== 'active') return;
      clearTimeout(timersRef.current.get(id));
      timersRef.current.delete(id);
      const ended = { ...share, status, endedAt: Date.now() };
      sharesRef.current = { ...sharesRef.current, [id]: ended };
      setShares((prev) => ({ ...prev, [id]: { ...(prev[id] || share), status, endedAt: ended.endedAt } }));
      pushUpdate(ended, { status });
      stopWatchIfIdle();
    },
    [pushUpdate, stopWatchIfIdle]
  );

  const onPosition = useCallback(
    (pos) => {
      const coords = {
        latitude: Number(pos.coords.latitude.toFixed(6)),
        longitude: Number(pos.coords.longitude.toFixed(6)),
        accuracy: Math.round(pos.coords.accuracy),
      };
      const now = Date.now();
      setError('');
      setShares((prev) => {
        const next = { ...prev };
        Object.values(prev).forEach((s) => {
          if (s.status === 'active') next[s.id] = { ...s, coords, updatedAt: now };
        });
        sharesRef.current = next;
        return next;
      });
      Object.values(sharesRef.current).forEach((s) => {
        if (s.status !== 'active') return;
        if (now - (lastSentRef.current.get(s.id) || 0) >= UPDATE_EVERY_MS) {
          lastSentRef.current.set(s.id, now);
          pushUpdate({ ...s, coords });
        }
      });
    },
    [pushUpdate]
  );

  const onWatchError = useCallback(
    (err) => {
      if (err.code === 1) {
        // permission revoked while sharing: end everything rather than silently show a stale pin
        Object.values(sharesRef.current).forEach((s) => s.status === 'active' && finish(s.id, 'stopped'));
        setError('Location permission was turned off, so live location sharing stopped.');
      }
      // timeouts / temporary signal loss: keep the last known position and wait
    },
    [finish]
  );

  const ensureWatch = useCallback(() => {
    if (watchRef.current !== null || !('geolocation' in navigator)) return;
    watchRef.current = navigator.geolocation.watchPosition(onPosition, onWatchError, {
      enableHighAccuracy: true,
      maximumAge: 5000,
      timeout: 20000,
    });
  }, [onPosition, onWatchError]);

  /** Begin sharing. `id` is the chat message that carries the live location. */
  const startShare = useCallback(
    ({ id, convId, durationMs, coords }) => {
      const now = Date.now();
      const share = { id, convId, startedAt: now, expiresAt: now + durationMs, durationMs, coords, updatedAt: now, status: 'active' };
      sharesRef.current = { ...sharesRef.current, [id]: share };
      setShares((prev) => ({ ...prev, [id]: share }));
      lastSentRef.current.set(id, now);
      timersRef.current.set(id, setTimeout(() => finish(id, 'expired'), durationMs));
      ensureWatch();
    },
    [ensureWatch, finish]
  );

  const stopShare = useCallback((id) => finish(id, 'stopped'), [finish]);

  const stopAllFor = useCallback(
    (convId) => Object.values(sharesRef.current).forEach((s) => s.convId === convId && s.status === 'active' && finish(s.id, 'stopped')),
    [finish]
  );

  const stopAll = useCallback(
    () => Object.values(sharesRef.current).forEach((s) => s.status === 'active' && finish(s.id, 'stopped')),
    [finish]
  );

  // Leaving the page / switching account ends all sharing: nothing keeps tracking in the background
  useEffect(
    () => () => {
      if (watchRef.current !== null) navigator.geolocation?.clearWatch(watchRef.current);
      timersRef.current.forEach((t) => clearTimeout(t));
    },
    []
  );

  const active = Object.values(shares).filter((s) => s.status === 'active');

  return { shares, active, startShare, stopShare, stopAllFor, stopAll, error, clearError: () => setError('') };
}
