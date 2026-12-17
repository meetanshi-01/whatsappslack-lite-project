import { useState, useEffect, useRef, useCallback } from 'react';
import { asset } from '../utils/assets.js';

const CANNED_REPLIES = [
  "Sounds good, thanks!",
  "Got it, I'll take a look.",
  "Can you send more details?",
  "Sure, let's sync on that.",
  "👍 Noted.",
  "I'll get back to you shortly.",
  "Perfect, thanks for the update!",
  "Let's discuss this in standup.",
];

const VIEW_ONCE_REPLIES = ['Opened it! 👀 Here’s one from me…', 'Ooh nice — sending one back 📸'];

// What a contact "sends back" after a view-once photo/video (links travel inside the encrypted message)
const VIEW_ONCE_MEDIA = [
  { kind: 'image', name: 'Sunset.jpg', mime: 'image/jpeg', size: 11769, url: asset('photos/view-1.jpg') },
  { kind: 'image', name: 'Lake.jpg', mime: 'image/jpeg', size: 15494, url: asset('photos/view-2.jpg') },
  { kind: 'image', name: 'City.jpg', mime: 'image/jpeg', size: 40428, url: asset('photos/view-3.jpg') },
  { kind: 'video', name: 'Party.mp4', mime: 'video/mp4', size: 58705, url: asset('videos/view-1.mp4') },
];

const MEDIA_REPLIES = [
  'Nice one! 😍',
  'Got the file, thanks! 👍',
  'Love this 🔥',
  'Received — will check it out.',
];

const GROUP_EXTRA_REPLIES = ['👍', 'Same here!', 'Agreed 💯', '😂', 'Nice!', '+1'];

const LIVE_REPLIES = ['Got it — I can see where you are 👀', 'Following your live location 📍', 'Nice, see you soon!'];

const STICKER_REPLIES = ['😂', '😍', 'Love it! 🥰', 'Haha nice one'];

const LOCATION_REPLIES = [
  'Thanks, got your location 📍',
  'On my way! 🚗',
  'Perfect, see you there!',
];

/**
 * Simulates a real-time chat socket connection for a given conversation.
 * Every outgoing message is encrypted on this device before it reaches the
 * (simulated) relay, and every reply is decrypted here — plaintext never
 * leaves the client. Plaintext is refused if no encrypted session is ready.
 */
export default function useChatSocket(conversation, { onIncoming, session } = {}) {
  const [messages, setMessages] = useState(conversation?.messages || []);
  const [isTyping, setIsTyping] = useState(false);
  const [typingName, setTypingName] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('connecting');

  const connectTimeoutRef = useRef(null);
  const timersRef = useRef([]);
  const generationRef = useRef(0); // bumps on conversation change so stale replies are dropped
  const onIncomingRef = useRef(onIncoming);
  onIncomingRef.current = onIncoming;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const clearTimers = () => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  };
  const later = (fn, ms) => {
    timersRef.current.push(setTimeout(fn, ms));
  };

  // Reset + "reconnect" whenever the active conversation changes
  useEffect(() => {
    generationRef.current += 1;
    clearTimers();
    setMessages(conversation?.messages || []);
    setIsTyping(false);
    setTypingName('');
    setConnectionStatus(conversation ? 'connecting' : 'idle');

    if (conversation) {
      connectTimeoutRef.current = setTimeout(() => {
        setConnectionStatus('connected');
      }, 500);
    }

    return () => {
      clearTimeout(connectTimeoutRef.current);
    };
  }, [conversation?.id]);

  // Cleanup all pending timers on unmount
  useEffect(() => {
    return () => {
      generationRef.current += 1;
      clearTimeout(connectTimeoutRef.current);
      clearTimers();
    };
  }, []);

  const sendMessage = useCallback(
    (input) => {
      const activeSession = sessionRef.current;
      if (!conversation || !activeSession || activeSession.conversationId !== conversation.id) return; // never fall back to plaintext
      if (conversation.blocked) return; // you blocked this person

      // Accept a plain string or { text, attachments, location }
      const payload = typeof input === 'string' ? { text: input } : input || {};
      const trimmed = (payload.text || '').trim();
      const attachments = payload.attachments || [];
      const location = payload.location || null;
      const sticker = payload.sticker || null;
      const liveLocation = payload.liveLocation || null;
      // "View once" only applies to photos and videos
      const viewOnce = !!payload.viewOnce && attachments.length > 0 && attachments.every((a) => (a.kind === 'image' || a.kind === 'video') && !a.gif);
      if (!trimmed && attachments.length === 0 && !location && !sticker && !liveLocation) return;

      clearTimers();
      setIsTyping(false);
      const generation = generationRef.current;
      const isGroup = !!conversation.isGroup;

      const outgoing = {
        id: `m-${Date.now()}`,
        sender: 'me',
        text: trimmed,
        ...(attachments.length ? { attachments } : {}),
        ...(location ? { location } : {}),
        ...(sticker ? { sticker } : {}),
        ...(liveLocation ? { liveLocation } : {}),
        ...(viewOnce ? { viewOnce: true } : {}),
        timestamp: new Date().toISOString(),
        status: 'pending',
      };

      setMessages((prev) => [...prev, outgoing]);

      (async () => {
        let received;
        try {
          const fileKey = attachments.length ? await activeSession.createAttachmentKey() : null;

          // 1. Encrypt on this device — separately for every recipient — and hand the ciphertext to the relay
          const envelopes = await activeSession.send(
            {
              text: trimmed,
              location,
              sticker,
              liveLocation,
              viewOnce,
              attachments: attachments.map(({ id, kind, name, size, mime, gif, remote, url }) => ({
                id, kind, name, size, mime, gif,
                // a remote GIF is just a link, which travels inside the encrypted message
                ...(remote ? { remote: true, url } : {}),
              })),
              fileKey: fileKey?.raw || null,
            },
            outgoing.id
          );
          // 2. Attachment bytes are encrypted too (once, with the per-message file key)
          for (let i = 0; i < attachments.length; i += 1) {
            if (attachments[i].remote) continue; // nothing to upload, only a link
            const buffer = await (await fetch(attachments[i].url)).arrayBuffer();
            await activeSession.sendAttachment(buffer, outgoing.id, i, fileKey.key);
          }
          // 3. Every recipient's device decrypts it (proves they can all read it)
          received = await activeSession.peerReceive(envelopes);

          // ✓ sent to the server, then ✓✓ delivered once the recipient's device decrypted it
          setMessages((prev) =>
            prev.map((m) =>
              m.id === outgoing.id
                ? {
                    ...m,
                    status: 'delivered',
                    enc: { iv: envelopes[0].iv, ct: envelopes[0].ct },
                    // view-once: the sender's own copy is dropped too, so it can't be opened again
                    ...(viewOnce ? { attachments: m.attachments.map((a) => ({ ...a, url: null })) } : {}),
                  }
                : m
            )
          );
          if (viewOnce) attachments.forEach((a) => a.url?.startsWith('blob:') && URL.revokeObjectURL(a.url));
        } catch {
          setMessages((prev) => prev.map((m) => (m.id === outgoing.id ? { ...m, status: 'failed' } : m)));
          return;
        }

        if (generation !== generationRef.current) return; // user switched chats

        const members = isGroup ? (conversation.members || []).filter((m) => !m.blocked) : [];
        const pickMember = () => members[Math.floor(Math.random() * members.length)];

        /** Encrypt a reply on the contact's device, decrypt it on ours, then show it. */
        const deliverReply = async (content, member) => {
          const replyId = `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          try {
            const replyEnvelope = await activeSession.peerSend(typeof content === 'string' ? { text: content } : content, replyId, member?.id);
            const decrypted = await activeSession.receive(replyEnvelope);
            if (generation !== generationRef.current) return;
            const incoming = {
              id: replyId,
              sender: 'them',
              ...(member ? { senderId: member.id, senderName: member.name } : {}),
              text: decrypted.text || '',
              ...(decrypted.attachments?.length ? { attachments: decrypted.attachments } : {}),
              ...(decrypted.viewOnce ? { viewOnce: true } : {}),
              timestamp: new Date().toISOString(),
              status: 'sent',
              enc: { iv: replyEnvelope.iv, ct: replyEnvelope.ct },
            };
            setMessages((prev) => [...prev, incoming]);
            onIncomingRef.current?.(incoming, conversation);
          } catch {
            /* a reply that fails to decrypt is dropped, like a corrupted packet */
          }
        };

        // view-once: after a while the recipient "opens" it (the sender sees "Opened")
        if (viewOnce) {
          setTimeout(() => {
            if (generation !== generationRef.current) return;
            setMessages((prev) => prev.map((m) => (m.id === outgoing.id ? { ...m, viewOnceOpened: true } : m)));
          }, 4500);
        }

        if (isGroup && members.length === 0) return; // everyone left in this group is blocked

        // Simulate someone typing, then replying (encrypted both ways)
        const first = isGroup ? pickMember() : null;
        later(() => {
          // the contact opened the chat: blue ticks
          setMessages((prev) => prev.map((m) => (m.sender === 'me' && m.status === 'delivered' ? { ...m, status: 'read' } : m)));
          setTypingName(first?.name || '');
          setIsTyping(true);
        }, 600);
        later(async () => {
          setIsTyping(false);
          if (generation !== generationRef.current) return;
          const pool = received.viewOnce
            ? VIEW_ONCE_REPLIES
            : received.sticker
            ? STICKER_REPLIES
            : received.liveLocation
            ? LIVE_REPLIES
            : received.location
            ? LOCATION_REPLIES
            : received.attachments?.length
            ? MEDIA_REPLIES
            : CANNED_REPLIES;
          await deliverReply(pool[Math.floor(Math.random() * pool.length)], first);

          // They answer a view-once with a view-once of their own
          if (received.viewOnce) {
            const pick = VIEW_ONCE_MEDIA[Math.floor(Math.random() * VIEW_ONCE_MEDIA.length)];
            later(async () => {
              if (generation !== generationRef.current) return;
              await deliverReply(
                { text: '', viewOnce: true, attachments: [{ id: `vo-${Date.now()}`, remote: true, ...pick }] },
                first
              );
            }, 1200);
          }

          // In groups, a second member sometimes chimes in
          if (isGroup && members.length > 1 && Math.random() < 0.4) {
            const others = members.filter((m) => m.id !== first.id);
            const second = others[Math.floor(Math.random() * others.length)];
            later(() => {
              if (generation !== generationRef.current) return;
              setTypingName(second.name);
              setIsTyping(true);
            }, 400);
            later(async () => {
              setIsTyping(false);
              if (generation !== generationRef.current) return;
              await deliverReply(GROUP_EXTRA_REPLIES[Math.floor(Math.random() * GROUP_EXTRA_REPLIES.length)], second);
            }, 1700);
          }
        }, 1500);
      })();

      return outgoing.id;
    },
    [conversation]
  );

  /** Append a custom entry (e.g. a call log) to the open conversation. */
  const appendMessage = useCallback((message) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  /** Patch one message (e.g. mark a view-once photo as opened). */
  const updateMessage = useCallback((id, patch) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, ...(typeof patch === 'function' ? patch(m) : patch) } : m)));
  }, []);

  return { messages, sendMessage, appendMessage, updateMessage, isTyping, typingName, connectionStatus };
}
