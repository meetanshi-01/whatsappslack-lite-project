import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth, normalizeContact } from './AuthContext.jsx';
import { initialConversations } from '../data/mockConversations.js';
import { getInitials } from '../utils/avatar.js';
import { validateContactString } from '../utils/phone.js';
import { toDateKey, validateBirthdate } from '../utils/birthday.js';

const SettingsContext = createContext(null);

const DEFAULT_NOTIFICATIONS = {
  messages: true, // show/play alerts for new messages
  messageSound: true,
  preview: true, // show message text in browser notifications
  calls: true, // incoming call alerts
  vibrate: true, // vibrate on incoming calls (phones)
};
const DEFAULT_SECURITY = { verified: {}, fingerprints: {}, lock: null, lockedChats: [] };
const DEFAULT_BIRTHDAYS = { notified: {}, promptDismissed: false };
const DEFAULT_SOUNDS = { ringtone: 'classic', messageTone: 'ding', volume: 70 };

// Demo data: Priya's birthday is set to today's date so the birthday feature is visible right away.
const _now = new Date();
const _today = toDateKey(_now);
const SEEDED_BIRTHDAYS = {
  c1: `${_now.getFullYear() - 27}${_today.slice(4)}`,
  c2: '1995-03-14',
  c4: '1999-08-21',
};

const DEFAULT_CONTACTS = initialConversations.map((c) => ({
  id: c.id,
  name: c.name,
  avatar: c.avatar,
  online: c.online,
  contact: '',
  ...(SEEDED_BIRTHDAYS[c.id] ? { birthday: SEEDED_BIRTHDAYS[c.id] } : {}),
  ...(c.isGroup ? { isGroup: true, members: c.members } : {}),
}));

/** Older saves had "Design Team" as a plain contact — turn it into the real group. */
function migrateContacts(contacts) {
  return contacts.map((c) => {
    const seeded = DEFAULT_CONTACTS.find((d) => d.id === c.id);
    let next = c;
    if (seeded?.isGroup && !c.isGroup) next = { ...next, avatar: seeded.avatar, isGroup: true, members: seeded.members };
    if (seeded?.birthday && !('birthday' in c)) next = { ...next, birthday: seeded.birthday };
    return next;
  });
}

const storageKey = (userId) => `wsl_settings_${userId}`;

function load(userId) {
  const fallback = { notifications: DEFAULT_NOTIFICATIONS, sounds: DEFAULT_SOUNDS, contacts: DEFAULT_CONTACTS, security: DEFAULT_SECURITY, birthdays: DEFAULT_BIRTHDAYS, blocked: [] };
  if (!userId) return fallback;
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey(userId))) || {};
    return {
      notifications: { ...DEFAULT_NOTIFICATIONS, ...parsed.notifications },
      sounds: { ...DEFAULT_SOUNDS, ...parsed.sounds },
      contacts: Array.isArray(parsed.contacts) ? migrateContacts(parsed.contacts) : DEFAULT_CONTACTS,
      security: { ...DEFAULT_SECURITY, ...parsed.security },
      birthdays: { ...DEFAULT_BIRTHDAYS, ...parsed.birthdays },
      blocked: Array.isArray(parsed.blocked) ? parsed.blocked : [],
    };
  } catch {
    return fallback;
  }
}

function save(userId, data) {
  if (!userId) return;
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(data));
  } catch {
    /* storage full / unavailable — settings just won't persist */
  }
}

export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState(() => load(userId));

  // Load the right user's settings when someone logs in / out
  useEffect(() => {
    setState(load(userId));
  }, [userId]);

  const update = useCallback(
    (fn) => {
      setState((prev) => {
        const next = fn(prev);
        save(userId, next);
        return next;
      });
    },
    [userId]
  );

  const updateNotifications = useCallback(
    (patch) => update((prev) => ({ ...prev, notifications: { ...prev.notifications, ...patch } })),
    [update]
  );

  const updateSounds = useCallback(
    (patch) => update((prev) => ({ ...prev, sounds: { ...prev.sounds, ...patch } })),
    [update]
  );

  /** Adds a contact. Returns { success, error?, contact? }. */
  const addContact = useCallback(
    ({ name, contact, birthday = '' }) => {
      const trimmedName = (name || '').trim();
      const trimmedContact = (contact || '').trim();

      if (trimmedName.length < 2) return { success: false, error: 'Enter a name (at least 2 characters).' };
      if (trimmedName.length > 40) return { success: false, error: 'Name must be 40 characters or fewer.' };
      // Phones need a valid number with country code; emails must be valid
      const check = validateContactString(trimmedContact);
      if (!check.ok) return { success: false, error: check.error };

      const birthCheck = validateBirthdate(birthday);
      if (!birthCheck.ok) return { success: false, error: birthCheck.error };

      const key = normalizeContact(check.value);
      if (user && normalizeContact(user.contact) === key) {
        return { success: false, error: "That's your own number/email." };
      }
      if (state.contacts.some((c) => c.contact && normalizeContact(c.contact) === key)) {
        return { success: false, error: 'This person is already in your contacts.' };
      }

      const newContact = {
        id: `ct-${Date.now()}`,
        name: trimmedName,
        contact: check.value,
        avatar: getInitials(trimmedName),
        online: true,
        birthday: birthday || '',
      };
      update((prev) => ({ ...prev, contacts: [newContact, ...prev.contacts] }));
      return { success: true, contact: newContact };
    },
    [state.contacts, update, user]
  );

  /** Removes a contact (and drops them from every group) or deletes a group. */
  const removeContact = useCallback(
    (id) =>
      update((prev) => ({
        ...prev,
        contacts: prev.contacts
          .filter((c) => c.id !== id)
          .map((c) => (c.isGroup ? { ...c, members: c.members.filter((m) => m !== id) } : c))
          .filter((c) => !c.isGroup || c.members.length >= 1),
        security: { ...prev.security, lockedChats: prev.security.lockedChats.filter((x) => x !== id) },
        blocked: prev.blocked.filter((x) => x !== id),
      })),
    [update]
  );

  /** Creates a group from existing contacts. Returns { success, error?, group? }. */
  const createGroup = useCallback(
    ({ name, avatar, memberIds }) => {
      const trimmed = (name || '').trim();
      if (trimmed.length < 2) return { success: false, error: 'Give the group a name (at least 2 characters).' };
      if (trimmed.length > 40) return { success: false, error: 'Group name must be 40 characters or fewer.' };
      const valid = [...new Set(memberIds)].filter((id) => state.contacts.some((c) => c.id === id && !c.isGroup));
      if (valid.length < 2) return { success: false, error: 'Pick at least 2 people for the group.' };
      if (state.contacts.some((c) => c.isGroup && c.name.toLowerCase() === trimmed.toLowerCase())) {
        return { success: false, error: 'You already have a group with this name.' };
      }
      const group = {
        id: `g-${Date.now()}`,
        name: trimmed,
        avatar: avatar || '👥',
        isGroup: true,
        members: valid,
        online: false,
        contact: '',
      };
      update((prev) => ({ ...prev, contacts: [group, ...prev.contacts] }));
      return { success: true, group };
    },
    [state.contacts, update]
  );

  /** Rename a group and/or change its members (min. 1 other person). */
  const updateGroup = useCallback(
    (id, patch) => {
      if (patch.name !== undefined) {
        const t = patch.name.trim();
        if (t.length < 2 || t.length > 40) return { success: false, error: 'Group name must be 2–40 characters.' };
      }
      if (patch.members !== undefined && patch.members.length < 1) {
        return { success: false, error: 'A group needs at least one other member.' };
      }
      update((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) =>
          c.id === id && c.isGroup
            ? { ...c, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}), ...(patch.members ? { members: patch.members } : {}) }
            : c
        ),
      }));
      return { success: true };
    },
    [update]
  );

  /** Mark a contact's safety number as verified (or not). */
  const setVerified = useCallback(
    (contactId, verified) =>
      update((prev) => ({
        ...prev,
        security: { ...prev.security, verified: { ...prev.security.verified, [contactId]: verified } },
      })),
    [update]
  );

  /**
   * Remember the safety number we last saw for a contact. If it differs from the
   * stored one, verification is reset and `true` is returned ("security code changed").
   */
  const syncFingerprint = useCallback(
    (contactId, fingerprint) => {
      const saved = state.security.fingerprints[contactId];
      if (saved === fingerprint) return false;
      update((prev) => ({
        ...prev,
        security: {
          ...prev.security,
          fingerprints: { ...prev.security.fingerprints, [contactId]: fingerprint },
          verified: saved ? { ...prev.security.verified, [contactId]: false } : prev.security.verified,
        },
      }));
      return !!saved;
    },
    [state.security.fingerprints, update]
  );

  /** Edit a saved contact's name and/or birthday. Returns { success, error? }. */
  const updateContact = useCallback(
    (id, patch) => {
      if (patch.name !== undefined) {
        const t = patch.name.trim();
        if (t.length < 2 || t.length > 40) return { success: false, error: 'Name must be 2–40 characters.' };
      }
      if (patch.birthday !== undefined) {
        const b = validateBirthdate(patch.birthday);
        if (!b.ok) return { success: false, error: b.error };
      }
      update((prev) => ({
        ...prev,
        contacts: prev.contacts.map((c) =>
          c.id === id
            ? {
                ...c,
                ...(patch.name !== undefined ? { name: patch.name.trim(), avatar: c.isGroup ? c.avatar : getInitials(patch.name) } : {}),
                ...(patch.birthday !== undefined ? { birthday: patch.birthday } : {}),
              }
            : c
        ),
      }));
      return { success: true };
    },
    [update]
  );

  /** Chat lock: the passkey is stored only as a salted hash. */
  const setLockRecord = useCallback(
    (record) => update((prev) => ({ ...prev, security: { ...prev.security, lock: record } })),
    [update]
  );

  /** Removes the passkey and unlocks every chat. */
  const clearLock = useCallback(
    () => update((prev) => ({ ...prev, security: { ...prev.security, lock: null, lockedChats: [] } })),
    [update]
  );

  const setChatLocked = useCallback(
    (chatId, locked) =>
      update((prev) => {
        const set = new Set(prev.security.lockedChats);
        if (locked) set.add(chatId);
        else set.delete(chatId);
        return { ...prev, security: { ...prev.security, lockedChats: [...set] } };
      }),
    [update]
  );

  /** Remember which birthdays we've already announced today (so we only notify once). */
  const markBirthdaysNotified = useCallback(
    (ids) =>
      update((prev) => {
        const today = toDateKey();
        const notified = { ...prev.birthdays.notified };
        ids.forEach((id) => { notified[id] = today; });
        return { ...prev, birthdays: { ...prev.birthdays, notified } };
      }),
    [update]
  );

  const dismissBirthdayPrompt = useCallback(
    () => update((prev) => ({ ...prev, birthdays: { ...prev.birthdays, promptDismissed: true } })),
    [update]
  );

  /** Block / unblock a person (groups can't be blocked). */
  const blockContact = useCallback(
    (id) =>
      update((prev) => {
        const target = prev.contacts.find((c) => c.id === id);
        if (!target || target.isGroup || prev.blocked.includes(id)) return prev;
        return { ...prev, blocked: [...prev.blocked, id] };
      }),
    [update]
  );
  const unblockContact = useCallback(
    (id) => update((prev) => ({ ...prev, blocked: prev.blocked.filter((x) => x !== id) })),
    [update]
  );

  const value = {
    blocked: state.blocked,
    blockContact,
    unblockContact,
    birthdays: state.birthdays,
    updateContact,
    setLockRecord,
    clearLock,
    setChatLocked,
    markBirthdaysNotified,
    dismissBirthdayPrompt,
    security: state.security,
    setVerified,
    syncFingerprint,
    notifications: state.notifications,
    sounds: state.sounds,
    contacts: state.contacts,
    updateNotifications,
    updateSounds,
    addContact,
    removeContact,
    createGroup,
    updateGroup,
  };

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within a SettingsProvider');
  return ctx;
}
