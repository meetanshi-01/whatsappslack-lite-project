import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import WelcomeModal from '../components/WelcomeModal.jsx';
import Sidebar from '../components/Sidebar.jsx';
import Header from '../components/Header.jsx';
import ChatWindow from '../components/ChatWindow.jsx';
import MessageInput from '../components/MessageInput.jsx';
import AddContactModal from '../components/AddContactModal.jsx';
import SettingsModal from '../components/SettingsModal.jsx';
import CallScreen from '../components/CallScreen.jsx';
import CreateGroupModal from '../components/CreateGroupModal.jsx';
import GroupInfoModal from '../components/GroupInfoModal.jsx';
import EncryptionDialog from '../components/EncryptionDialog.jsx';
import LockScreen from '../components/LockScreen.jsx';
import PasskeyDialog from '../components/PasskeyDialog.jsx';
import BirthdayNotice from '../components/BirthdayNotice.jsx';
import BirthdayPrompt from '../components/BirthdayPrompt.jsx';
import ContactInfoModal from '../components/ContactInfoModal.jsx';
import BlockDialog from '../components/BlockDialog.jsx';
import BlockedBar from '../components/BlockedBar.jsx';
import LiveShareBanner from '../components/LiveShareBanner.jsx';
import useLiveLocation from '../hooks/useLiveLocation.js';
import useConversationCrypto from '../hooks/useConversationCrypto.js';
import useChatSocket from '../hooks/useChatSocket.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { birthdaysToday, isBirthdayToday, toDateKey } from '../utils/birthday.js';
import { initialConversations } from '../data/mockConversations.js';
import { playMessageTone, unlockAudio } from '../utils/sounds.js';
import { showBrowserNotification } from '../utils/notify.js';
import { asset } from '../utils/assets.js';
import { getMessagePreview } from '../utils/messageUtils.js';

/** Builds the conversation list from saved contacts/groups, keeping any messages already loaded. */
function contactsToConversations(contacts, previous) {
  const resolveMembers = (group) =>
    (group.members || [])
      .map((id) => contacts.find((x) => x.id === id))
      .filter(Boolean)
      .map(({ id, name, avatar }) => ({ id, name, avatar }));

  return contacts.map((contact) => {
    const base = {
      name: contact.name,
      avatar: contact.avatar,
      online: contact.online,
      ...(contact.isGroup ? { isGroup: true, members: resolveMembers(contact) } : {}),
    };
    const existing = previous.find((c) => c.id === contact.id);
    if (existing) return { ...existing, ...base };
    const seeded = initialConversations.find((c) => c.id === contact.id);
    if (seeded) return { ...seeded, ...base };
    return { id: contact.id, unread: 0, messages: [], ...base };
  });
}

export default function Chat() {
  const { user, welcome } = useAuth();
  const {
    contacts, notifications, sounds, security, birthdays, blocked, blockContact, unblockContact,
    setVerified, syncFingerprint, setChatLocked, setLockRecord, markBirthdaysNotified, dismissBirthdayPrompt,
  } = useSettings();
  const [conversations, setConversations] = useState(() => contactsToConversations(contacts, []));
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddContact, setShowAddContact] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState('profile');
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [unlockedIds, setUnlockedIds] = useState(() => new Set()); // locked chats currently opened with the passkey
  const [passkeyFor, setPasskeyFor] = useState(null); // chat waiting for a first passkey to be created
  const [pendingWish, setPendingWish] = useState(null); // birthday wish queued for a chat
  const [confirmBlock, setConfirmBlock] = useState(null); // { id, name } waiting for confirmation
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showGroupInfo, setShowGroupInfo] = useState(false);
  const [showEncryption, setShowEncryption] = useState(false);
  const [keyChanged, setKeyChanged] = useState(false);
  const [call, setCall] = useState(null); // { mode: 'voice' | 'video', direction: 'outgoing' | 'incoming' }
  const inputRef = useRef(null);

  // Blocked people (the flag is also set on group members so replies skip them)
  const blockedIds = useMemo(() => new Set(blocked), [blocked]);
  const viewConversations = useMemo(
    () =>
      conversations.map((c) => ({
        ...c,
        blocked: blockedIds.has(c.id),
        ...(c.members ? { members: c.members.map((m) => ({ ...m, blocked: blockedIds.has(m.id) })) } : {}),
      })),
    [conversations, blockedIds]
  );
  const conversationsRef = useRef(viewConversations);
  conversationsRef.current = viewConversations;

  const activeConversation = viewConversations.find((c) => c.id === activeConversationId) || null;

  // Live location: one shared GPS watcher for every chat you're sharing with
  const live = useLiveLocation({
    userId: user.id,
    getConversation: (id) => conversationsRef.current.find((c) => c.id === id),
  });

  // Chats the user locked (only meaningful while a passkey exists)
  const lockedIds = useMemo(() => new Set(security.lock ? security.lockedChats : []), [security.lock, security.lockedChats]);
  const activeLocked = !!activeConversation && lockedIds.has(activeConversation.id) && !unlockedIds.has(activeConversation.id);

  // Sound + browser notification for incoming messages, honouring Settings
  const handleIncoming = useCallback(
    (message, conv) => {
      if (!notifications.messages) return;
      if (notifications.messageSound && sounds.messageTone !== 'none') {
        playMessageTone(sounds.messageTone, sounds.volume);
      }
      if (document.hidden) {
        // locked chats never reveal who wrote or what
        const hide = lockedIds.has(conv.id) || !notifications.preview;
        showBrowserNotification(lockedIds.has(conv.id) ? 'WhatsAppSlack Lite' : conv.name, hide ? 'New message' : getMessagePreview(message));
      }
    },
    [notifications, sounds, lockedIds]
  );

  // End-to-end encrypted session for the open conversation
  const crypto = useConversationCrypto(activeConversation);

  const { messages, sendMessage, appendMessage, updateMessage, isTyping, typingName, connectionStatus } = useChatSocket(
    activeConversation,
    { onIncoming: handleIncoming, session: crypto.session }
  );

  // Warn (and reset verification) if the security code for a contact changed
  useEffect(() => {
    if (crypto.status === 'ready' && crypto.session) {
      // Compare each participant's security code with the one we saw last time
      const changes = crypto.session.peers.map((peer) => syncFingerprint(peer.id, peer.safetyKey));
      setKeyChanged(changes.some(Boolean));
    } else {
      setKeyChanged(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crypto.session]);

  useEffect(() => {
    setShowEncryption(false);
    setShowGroupInfo(false);
    setShowContactInfo(false);
  }, [activeConversationId]);

  // A chat counts as verified once every participant's security code is verified
  const peerIds = crypto.session
    ? crypto.session.peers.map((p) => p.id)
    : activeConversation && !activeConversation.isGroup
    ? [activeConversation.id]
    : [];
  const isVerified = peerIds.length > 0 && peerIds.every((id) => security.verified[id]);

  // Keep conversations in step with the saved contact list (add / remove / rename)
  useEffect(() => {
    setConversations((prev) => contactsToConversations(contacts, prev));
  }, [contacts]);

  useEffect(() => {
    if (activeConversationId && !contacts.some((c) => c.id === activeConversationId)) {
      setActiveConversationId(null);
    }
  }, [contacts, activeConversationId]);

  // Keep the sidebar preview in sync with the live message stream
  useEffect(() => {
    if (!activeConversationId) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversationId ? { ...c, messages } : c))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages, activeConversationId]);

  // Focus the message input whenever a new conversation is opened
  useEffect(() => {
    if (activeConversationId) {
      inputRef.current?.focus();
    }
  }, [activeConversationId]);

  /* ----------------------------- Chat lock ----------------------------- */

  const relock = useCallback((id) => {
    setUnlockedIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  // A locked chat locks again as soon as you leave it…
  const previousChatRef = useRef(null);
  useEffect(() => {
    const prev = previousChatRef.current;
    if (prev && prev !== activeConversationId) relock(prev);
    previousChatRef.current = activeConversationId;
  }, [activeConversationId, relock]);

  // …or when the tab is hidden / you switch away
  useEffect(() => {
    const onHide = () => document.hidden && setUnlockedIds(new Set());
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);

  const lockChat = () => {
    if (!activeConversation) return;
    if (!security.lock) return setPasskeyFor(activeConversation.id); // needs a passkey first
    setChatLocked(activeConversation.id, true);
    relock(activeConversation.id);
  };

  /* ----------------------------- Birthdays ----------------------------- */

  const todayKey = toDateKey();

  // chat id → names of whoever has a birthday today (a group shows a cake if any member does)
  const birthdayMap = useMemo(() => {
    const map = new Map();
    contacts.forEach((c) => {
      if (c.isGroup) {
        const names = (c.members || [])
          .map((id) => contacts.find((x) => x.id === id))
          .filter((m) => m && !blockedIds.has(m.id) && isBirthdayToday(m.birthday))
          .map((m) => m.name);
        if (names.length) map.set(c.id, names);
      } else if (!blockedIds.has(c.id) && isBirthdayToday(c.birthday)) {
        map.set(c.id, [c.name]);
      }
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contacts, todayKey, blockedIds]);

  // Birthdays we haven't announced yet today
  const birthdayNotice = useMemo(
    () => birthdaysToday(contacts).filter((c) => !blockedIds.has(c.id) && birthdays.notified[c.id] !== todayKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [contacts, birthdays.notified, todayKey, blockedIds]
  );
  const showNotice = !welcome && birthdayNotice.length > 0;

  // Browser notification + tone, once per person per page load
  const announcedRef = useRef(new Set());
  useEffect(() => {
    if (welcome) return;
    const fresh = birthdayNotice.filter((p) => !announcedRef.current.has(p.id));
    if (fresh.length === 0) return;
    fresh.forEach((p) => announcedRef.current.add(p.id));
    if (!notifications.messages) return;
    if (notifications.messageSound && sounds.messageTone !== 'none') playMessageTone(sounds.messageTone, sounds.volume);
    showBrowserNotification('🎂 Birthday today', `It's ${fresh.map((p) => p.name).join(', ')}'s birthday today!`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [birthdayNotice, welcome]);

  const handleWish = (person) => {
    markBirthdaysNotified([person.id]);
    setPendingWish({ id: person.id, name: person.name });
    setActiveConversationId(person.id);
    setConversations((prev) => prev.map((c) => (c.id === person.id ? { ...c, unread: 0 } : c)));
  };

  // Send the queued wish (text + birthday GIF) once that chat is open, unlocked and its encrypted session is ready
  useEffect(() => {
    if (!pendingWish || activeConversationId !== pendingWish.id || activeLocked) return;
    if (crypto.status !== 'ready' || crypto.session?.conversationId !== pendingWish.id) return;
    sendMessage({
      text: `Happy Birthday, ${pendingWish.name.split(' ')[0]}! 🎂🎉 Wishing you a wonderful year ahead!`,
      attachments: [{ id: `gif-${Date.now()}`, kind: 'image', name: 'Happy birthday.gif', mime: 'image/gif', size: 0, url: asset('gifs/birthday.gif'), gif: true }],
    });
    setPendingWish(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingWish, activeConversationId, activeLocked, crypto.status, crypto.session]);

  const showBirthdayPrompt = !welcome && !showNotice && !user.birthdate && !birthdays.promptDismissed;

  /* ------------------- Block, view-once and live location ------------------- */

  const handleBlock = () => {
    if (!confirmBlock) return;
    blockContact(confirmBlock.id);
    live.stopAllFor(confirmBlock.id); // blocking ends any live location shared with them
    setConfirmBlock(null);
    setShowContactInfo(false);
  };

  // Opening a view-once photo/video marks it opened and drops its media from the chat
  const handleViewOnceViewed = (id) =>
    updateMessage(id, (m) => ({
      viewOnceViewed: true,
      attachments: (m.attachments || []).map((a) => {
        if (a.url?.startsWith('blob:')) URL.revokeObjectURL(a.url);
        return { ...a, url: null };
      }),
    }));

  const startLive = ({ coords, durationMs }) => {
    if (!activeConversation || activeConversation.blocked) return;
    const startedAt = Date.now();
    const id = sendMessage({
      liveLocation: { startedAt, expiresAt: startedAt + durationMs, durationMs, ...coords },
    });
    if (id) live.startShare({ id, convId: activeConversation.id, durationMs, coords });
  };

  const openSettings = (tab = 'profile') => {
    setSettingsTab(tab);
    setShowSettings(true);
  };

  const handleSelectConversation = useCallback((id) => {
    setActiveConversationId(id);
    setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
  }, []);

  const handleBack = useCallback(() => setActiveConversationId(null), []);

  /* ----------------------------- Calls ----------------------------- */

  const startCall = (mode) => {
    if (!activeConversation || activeConversation.blocked) return;
    unlockAudio(); // user gesture → allow ringback audio
    setCall({ mode, direction: 'outgoing' });
  };

  const handleCallFinish = ({ status, duration }) => {
    if (call) {
      appendMessage({
        id: `call-${Date.now()}`,
        type: 'call',
        sender: call.direction === 'incoming' ? 'them' : 'me',
        call: { mode: call.mode, direction: call.direction, status, duration },
        timestamp: new Date().toISOString(),
        status: 'sent',
      });
    }
    setCall(null);
  };

  /** Used by Settings → "Simulate incoming call". */
  const simulateIncomingCall = () => {
    if (!notifications.calls) return { ok: false, error: 'Turn on call notifications first.' };
    const callers = viewConversations.filter((x) => !x.blocked);
    if (callers.length === 0) return { ok: false, error: 'Add a contact first so someone can call you.' };
    const caller = activeConversation && !activeConversation.blocked ? activeConversation : callers[Math.floor(Math.random() * callers.length)];
    handleSelectConversation(caller.id);
    setShowSettings(false);
    const mode = Math.random() < 0.5 ? 'voice' : 'video';
    setTimeout(() => setCall({ mode, direction: 'incoming' }), 400);
    return { ok: true };
  };

  return (
    <div className="flex h-screen min-h-0 flex-col bg-white dark:bg-wa-side">
      <WelcomeModal />
      {showNotice && (
        <BirthdayNotice
          people={birthdayNotice}
          onWish={handleWish}
          onDismiss={() => markBirthdaysNotified(birthdayNotice.map((p) => p.id))}
        />
      )}
      {showBirthdayPrompt && <BirthdayPrompt onDismiss={dismissBirthdayPrompt} />}

      <LiveShareBanner
        active={live.active}
        nameOf={(id) => (lockedIds.has(id) ? 'a locked chat' : viewConversations.find((x) => x.id === id)?.name || 'a chat')}
        onStop={live.stopShare}
        onStopAll={live.stopAll}
        onOpenChat={handleSelectConversation}
      />
      {live.error && (
        <div className="flex shrink-0 items-center justify-between gap-3 bg-red-50 px-4 py-2 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-200" role="alert">
          <span>{live.error}</span>
          <button type="button" onClick={live.clearError} aria-label="Dismiss" className="shrink-0 font-semibold">✕</button>
        </div>
      )}

      <main className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[minmax(320px,30%)_1fr]">
        <Sidebar
          conversations={viewConversations}
          activeConversationId={activeConversationId}
          onSelectConversation={handleSelectConversation}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onAddContact={() => setShowAddContact(true)}
          onNewGroup={() => setShowNewGroup(true)}
          onOpenSettings={openSettings}
          birthdayIds={birthdayMap}
          lockedIds={lockedIds}
          blockedIds={blockedIds}
          className={activeConversationId ? 'hidden md:flex' : 'flex'}
        />

        <div className={`min-h-0 min-w-0 flex-col ${activeConversationId ? 'flex' : 'hidden md:flex'}`}>
          {activeLocked ? (
            <LockScreen
              conversation={activeConversation}
              lockRecord={security.lock}
              onBack={handleBack}
              onUnlock={() => setUnlockedIds((prev) => new Set(prev).add(activeConversation.id))}
            />
          ) : (
            <>
              {activeConversation && (
                <Header
                  conversation={activeConversation}
                  isTyping={isTyping}
                  typingName={typingName}
                  onOpenInfo={() => (activeConversation.isGroup ? setShowGroupInfo(true) : setShowContactInfo(true))}
                  onBack={handleBack}
                  onVoiceCall={() => startCall('voice')}
                  onVideoCall={() => startCall('video')}
                  onOpenEncryption={() => setShowEncryption(true)}
                  verified={isVerified}
                  cryptoStatus={crypto.status}
                  birthdayNames={birthdayMap.get(activeConversation.id)}
                  isChatLocked={lockedIds.has(activeConversation.id)}
                  onLockChat={lockChat}
                  onLockNow={() => relock(activeConversation.id)}
                  onRemoveLock={() => setChatLocked(activeConversation.id, false)}
                  isBlocked={activeConversation.blocked}
                  onBlock={() => setConfirmBlock({ id: activeConversation.id, name: activeConversation.name })}
                  onUnblock={() => unblockContact(activeConversation.id)}
                />
              )}
              <ChatWindow
                conversation={activeConversation}
                messages={messages}
                isTyping={isTyping}
                cryptoStatus={crypto.status}
                onOpenEncryption={() => setShowEncryption(true)}
                liveShares={live.shares}
                onStopShare={live.stopShare}
                onViewOnceViewed={handleViewOnceViewed}
              />
              {activeConversation?.blocked && (
                <BlockedBar name={activeConversation.name} onUnblock={() => unblockContact(activeConversation.id)} />
              )}
              {activeConversation && !activeConversation.blocked && (
                <MessageInput
                  onSend={sendMessage}
                  onStartLive={startLive}
                  inputRef={inputRef}
                  secure={crypto.status === 'ready'}
                  secureError={crypto.status === 'error' ? crypto.error : ''}
                />
              )}
            </>
          )}
        </div>
      </main>

      {confirmBlock && <BlockDialog name={confirmBlock.name} onConfirm={handleBlock} onClose={() => setConfirmBlock(null)} />}

      {passkeyFor && (
        <PasskeyDialog
          mode="set"
          onClose={() => setPasskeyFor(null)}
          onSave={(record) => {
            setLockRecord(record);
            setChatLocked(passkeyFor, true);
            relock(passkeyFor);
            setPasskeyFor(null);
          }}
        />
      )}

      {showContactInfo && activeConversation && !activeConversation.isGroup && (
        <ContactInfoModal
          conversation={activeConversation}
          onClose={() => setShowContactInfo(false)}
          onWish={() => handleWish({ id: activeConversation.id, name: activeConversation.name })}
          isBlocked={activeConversation.blocked}
          onBlock={() => setConfirmBlock({ id: activeConversation.id, name: activeConversation.name })}
          onUnblock={() => unblockContact(activeConversation.id)}
        />
      )}

      {showAddContact && (
        <AddContactModal
          onClose={() => setShowAddContact(false)}
          onAdded={(contact) => {
            // contacts effect adds the conversation on the next render — open it right after
            setTimeout(() => handleSelectConversation(contact.id), 0);
          }}
        />
      )}

      {showNewGroup && (
        <CreateGroupModal
          onClose={() => setShowNewGroup(false)}
          onAddContact={() => setShowAddContact(true)}
          onCreated={(group) => setTimeout(() => handleSelectConversation(group.id), 0)}
        />
      )}

      {showGroupInfo && activeConversation?.isGroup && (
        <GroupInfoModal group={activeConversation} onClose={() => setShowGroupInfo(false)} />
      )}

      {showEncryption && activeConversation && (
        <EncryptionDialog
          conversation={activeConversation}
          session={crypto.session}
          status={crypto.status}
          error={crypto.error}
          verifiedMap={security.verified}
          keyChanged={keyChanged}
          onToggleVerified={(peerId, value) => setVerified(peerId, value)}
          onClose={() => setShowEncryption(false)}
        />
      )}

      {showSettings && (
        <SettingsModal initialTab={settingsTab} onClose={() => setShowSettings(false)} onSimulateCall={simulateIncomingCall} />
      )}

      {call && activeConversation && (
        <CallScreen
          key={`${call.direction}-${call.mode}`}
          contact={activeConversation}
          mode={call.mode}
          direction={call.direction}
          sounds={sounds}
          vibrate={notifications.vibrate}
          onFinish={handleCallFinish}
        />
      )}
    </div>
  );
}
