import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { ensureIdentity } from '../utils/e2ee.js';
import { parseE164, validateContactString } from '../utils/phone.js';
import { isBirthdayToday, ageToday, validateBirthdate } from '../utils/birthday.js';

const AuthContext = createContext(null);
const STORAGE_KEY = 'wsl_auth_user';
const ACCOUNTS_KEY = 'wsl_accounts';
const DEVICE_KEY = 'wsl_device_accounts'; // accounts signed in on this device, most recent first

/** Emails are case-insensitive; phone numbers ignore spaces and dashes. */
export function normalizeContact(contact) {
  const value = (contact || '').trim();
  if (value.includes('@')) return value.toLowerCase();
  return value.replace(/[^\d+]/g, ''); // phone numbers: keep digits and the leading +
}

/** Hash the password so it is never stored in plain text. */
async function hashPassword(password) {
  try {
    const data = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return btoa(unescape(encodeURIComponent(password)));
  }
}

function readAccounts() {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {};
  } catch {
    return {};
  }
}

function readDeviceKeys() {
  try {
    const list = JSON.parse(localStorage.getItem(DEVICE_KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeDeviceKeys(keys) {
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(keys));
  } catch {
    /* ignore */
  }
}

/** Summaries of every account signed in on this device (for the account switcher). */
function loadDeviceAccounts() {
  const accounts = readAccounts();
  return readDeviceKeys()
    .map((key) => ({ key, account: accounts[key] }))
    .filter((e) => e.account)
    .map(({ key, account }) => ({
      key,
      id: account.id,
      name: account.name,
      contact: account.contact,
      avatar: account.avatar || null,
    }));
}

function startSession(account, key) {
  const sessionUser = {
    id: account.id,
    name: account.name,
    contact: account.contact,
    bio: account.bio || '',
    avatar: account.avatar || null,
    birthdate: account.birthdate || '',
    loggedInAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionUser));
  // Remember this account on the device (most recent first)
  writeDeviceKeys([key, ...readDeviceKeys().filter((k) => k !== key)]);
  return sessionUser;
}

const welcomeFor = (account, extra) => ({
  name: account.name,
  birthday: isBirthdayToday(account.birthdate),
  age: ageToday(account.birthdate),
  ...extra,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [deviceAccounts, setDeviceAccounts] = useState(loadDeviceAccounts);
  const refreshDeviceAccounts = useCallback(() => setDeviceAccounts(loadDeviceAccounts()), []);

  // Sessions from before multi-account support: make sure the signed-in user is remembered
  useEffect(() => {
    if (!user) return;
    const key = normalizeContact(user.contact);
    if (!readDeviceKeys().includes(key) && readAccounts()[key]) {
      writeDeviceKeys([key, ...readDeviceKeys()]);
      refreshDeviceAccounts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drives the "Welcome" pop-up shown right after a successful login/sign-up/switch.
  const [welcome, setWelcome] = useState(null);
  const dismissWelcome = useCallback(() => setWelcome(null), []);

  /** Create a new account (sign-up flow) and sign the user in. */
  const signup = useCallback(async ({ contact, name, password, birthdate = '' }) => {
    // Phones must be a valid number WITH country code (e.g. +919876543210); emails must be valid
    const contactCheck = validateContactString(contact);
    if (!contactCheck.ok) return { success: false, error: contactCheck.error };
    contact = contactCheck.value;
    const key = normalizeContact(contact);
    const trimmedName = (name || '').trim();

    if (!trimmedName) return { success: false, error: 'Name is required.' };
    if (!password || password.length < 6) {
      return { success: false, error: 'Password must be at least 6 characters.' };
    }
    const birthCheck = validateBirthdate(birthdate);
    if (!birthCheck.ok) return { success: false, error: birthCheck.error };

    const accounts = readAccounts();
    if (accounts[key]) {
      return { success: false, error: 'An account with this email or phone already exists. Please log in.' };
    }

    const id = `u-${key.replace(/[^a-z0-9]/g, '-')}`;

    // Generate this user's encryption identity. Only the PUBLIC key is stored with
    // the account (like a key directory); the private key stays in the keystore.
    let publicKey = null;
    try {
      publicKey = (await ensureIdentity(id)).publicJwk;
    } catch {
      /* encryption unavailable (e.g. insecure context) — chats will explain this */
    }

    const account = {
      id,
      name: trimmedName,
      contact: contact.trim(),
      passwordHash: await hashPassword(password),
      publicKey,
      birthdate: birthdate || '',
    };
    accounts[key] = account;
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));

    setUser(startSession(account, key));
    refreshDeviceAccounts();
    setWelcome(welcomeFor(account, { isNew: true }));
    return { success: true };
  }, [refreshDeviceAccounts]);

  /** Log in an existing account with email/phone + password. */
  const login = useCallback(async ({ contact, password }) => {
    let key = normalizeContact(contact);
    if (!key) return { success: false, error: 'Enter your email or phone number.' };
    if (!password) return { success: false, error: 'Enter your password.' };

    const accounts = readAccounts();
    let account = accounts[key];
    // Accounts created before country codes existed were saved without one — still find them
    if (!account && key.startsWith('+')) {
      const parsed = parseE164(key);
      const legacy = parsed ? [parsed.national, `0${parsed.national}`, key.slice(1)] : [];
      const hit = legacy.find((k) => accounts[k]);
      if (hit) {
        key = hit;
        account = accounts[hit];
      }
    }
    if (!account) {
      return { success: false, error: 'No account found with this email or phone. Please sign up first.' };
    }
    if (account.passwordHash !== (await hashPassword(password))) {
      return { success: false, error: 'Incorrect password. Please try again.' };
    }

    // Make sure this device has an identity key and the directory entry matches it
    try {
      const identity = await ensureIdentity(account.id);
      if (JSON.stringify(identity.publicJwk) !== JSON.stringify(account.publicKey)) {
        account = { ...account, publicKey: identity.publicJwk };
        const fresh = readAccounts();
        fresh[key] = account;
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(fresh));
      }
    } catch {
      /* handled in chat UI */
    }

    setUser(startSession(account, key));
    refreshDeviceAccounts();
    setWelcome(welcomeFor(account, { isNew: false }));
    return { success: true };
  }, [refreshDeviceAccounts]);

  /** Update name / bio / avatar / birthdate for the signed-in user. */
  const updateProfile = useCallback(
    async ({ name, bio, avatar, birthdate }) => {
      if (!user) return { success: false, error: 'You are not signed in.' };
      const trimmedName = (name ?? user.name).trim();
      const trimmedBio = (bio ?? user.bio ?? '').trim();
      const nextBirthdate = birthdate ?? user.birthdate ?? '';
      if (trimmedName.length < 2) return { success: false, error: 'Name must be at least 2 characters.' };
      if (trimmedName.length > 40) return { success: false, error: 'Name must be 40 characters or fewer.' };
      if (trimmedBio.length > 140) return { success: false, error: 'Bio must be 140 characters or fewer.' };
      const birthCheck = validateBirthdate(nextBirthdate);
      if (!birthCheck.ok) return { success: false, error: birthCheck.error };

      try {
        const accounts = readAccounts();
        const key = normalizeContact(user.contact);
        if (accounts[key]) {
          accounts[key] = { ...accounts[key], name: trimmedName, bio: trimmedBio, avatar: avatar ?? null, birthdate: nextBirthdate };
          localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
        }
        const nextUser = { ...user, name: trimmedName, bio: trimmedBio, avatar: avatar ?? null, birthdate: nextBirthdate };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
        setUser(nextUser);
        refreshDeviceAccounts();
        return { success: true };
      } catch {
        return { success: false, error: 'Could not save — your browser storage may be full.' };
      }
    },
    [user, refreshDeviceAccounts]
  );

  /** Re-check the signed-in user's account password (used before sensitive actions). */
  const verifyPassword = useCallback(
    async (password) => {
      if (!user || !password) return false;
      const account = readAccounts()[normalizeContact(user.contact)];
      return !!account && account.passwordHash === (await hashPassword(password));
    },
    [user]
  );

  /** Update the public key in the account directory after the user resets their keys. */
  const publishPublicKey = useCallback(
    (publicKey) => {
      if (!user) return;
      try {
        const accounts = readAccounts();
        const key = normalizeContact(user.contact);
        if (accounts[key]) {
          accounts[key] = { ...accounts[key], publicKey };
          localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
        }
      } catch {
        /* ignore */
      }
    },
    [user]
  );

  /** Switch to another account that is already signed in on this device. */
  const switchAccount = useCallback(
    (key) => {
      const account = readAccounts()[key];
      if (!account || !readDeviceKeys().includes(key)) return { success: false, error: 'That account is no longer on this device.' };
      setUser(startSession(account, key));
      refreshDeviceAccounts();
      setWelcome(welcomeFor(account, { isNew: false, switched: true }));
      return { success: true };
    },
    [refreshDeviceAccounts]
  );

  /**
   * Log out of the current account (or every account with { all: true }).
   * If other accounts are signed in on this device, switches to the next one.
   * Returns 'switched' or 'out'.
   */
  const logout = useCallback(
    ({ all = false } = {}) => {
      const currentKey = user ? normalizeContact(user.contact) : null;
      const remaining = all ? [] : readDeviceKeys().filter((k) => k !== currentKey);
      writeDeviceKeys(remaining);
      const accounts = readAccounts();
      const next = remaining.find((k) => accounts[k]);

      if (next) {
        setUser(startSession(accounts[next], next));
        refreshDeviceAccounts();
        setWelcome(welcomeFor(accounts[next], { isNew: false, switched: true }));
        return 'switched';
      }
      localStorage.removeItem(STORAGE_KEY);
      writeDeviceKeys([]);
      setUser(null);
      setWelcome(null);
      refreshDeviceAccounts();
      return 'out';
    },
    [user, refreshDeviceAccounts]
  );

  const value = {
    user,
    isAuthenticated: !!user,
    deviceAccounts,
    signup,
    login,
    logout,
    switchAccount,
    updateProfile,
    verifyPassword,
    publishPublicKey,
    welcome,
    dismissWelcome,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
