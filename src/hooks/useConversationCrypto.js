import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { createSession, onIdentityChange } from '../utils/e2ee.js';

/**
 * Sets up the encrypted session for the open conversation.
 * Returns { status: 'idle' | 'loading' | 'ready' | 'error', session, error }.
 */
export default function useConversationCrypto(conversation) {
  const { user } = useAuth();
  const [state, setState] = useState({ status: 'idle', session: null, error: '' });
  const [epoch, setEpoch] = useState(0);

  // Re-key when the user regenerates their identity in Settings
  useEffect(() => onIdentityChange(() => setEpoch((n) => n + 1)), []);

  const conversationId = conversation?.id;
  const userId = user?.id;
  // Everyone else in the chat: the contact itself, or every member of a group
  const peerKey = conversation ? (conversation.isGroup ? (conversation.members || []).map((m) => m.id) : [conversation.id]).join(',') : '';

  useEffect(() => {
    if (!conversationId || !userId) {
      setState({ status: 'idle', session: null, error: '' });
      return undefined;
    }
    let cancelled = false;
    setState({ status: 'loading', session: null, error: '' });
    createSession(userId, { id: conversationId, peerIds: peerKey ? peerKey.split(',') : [] })
      .then((session) => !cancelled && setState({ status: 'ready', session, error: '' }))
      .catch((err) =>
        !cancelled && setState({ status: 'error', session: null, error: err?.message || 'Could not set up encryption.' })
      );
    return () => {
      cancelled = true;
    };
  }, [conversationId, userId, peerKey, epoch]);

  return state;
}
