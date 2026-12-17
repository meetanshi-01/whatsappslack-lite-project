import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import { verifyPasskey } from '../utils/lock.js';

const MAX_TRIES = 5;
const COOLDOWN_SECONDS = 30;

/** Shown instead of a locked chat until the passkey is entered. */
export default function LockScreen({ conversation, lockRecord, onUnlock, onBack }) {
  const { verifyPassword } = useAuth();
  const { clearLock } = useSettings();
  const [passkey, setPasskey] = useState('');
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const [shake, setShake] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [accountPassword, setAccountPassword] = useState('');
  const inputRef = useRef(null);

  useEffect(() => inputRef.current?.focus(), [conversation.id, resetting]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const submit = async (e) => {
    e.preventDefault();
    if (cooldown > 0 || busy || !passkey) return;
    setBusy(true);
    const ok = await verifyPasskey(passkey, lockRecord);
    setBusy(false);
    if (ok) return onUnlock();

    const used = tries + 1;
    setPasskey('');
    setShake(true);
    setTimeout(() => setShake(false), 500);
    if (used >= MAX_TRIES) {
      setTries(0);
      setCooldown(COOLDOWN_SECONDS);
      setError(`Too many wrong attempts. Try again in ${COOLDOWN_SECONDS} seconds.`);
    } else {
      setTries(used);
      setError(`Incorrect passkey. ${MAX_TRIES - used} ${MAX_TRIES - used === 1 ? 'try' : 'tries'} left.`);
    }
    inputRef.current?.focus();
  };

  const resetWithPassword = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await verifyPassword(accountPassword);
    setBusy(false);
    if (!ok) return setError('That account password is incorrect.');
    clearLock(); // removes the passkey and unlocks every chat
    onUnlock();
  };

  return (
    <section className="wa-wallpaper flex min-h-0 flex-1 flex-col" aria-label={`${conversation.name} is locked`}>
      <div className="flex h-[60px] shrink-0 items-center gap-2 bg-wa-panel px-3 dark:bg-wa-panelDark md:hidden">
        <button type="button" onClick={onBack} aria-label="Back to chats" className="rounded-full p-2 text-gray-600 hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-wa-mutedDark dark:hover:bg-white/10">←</button>
        <span className="text-base font-medium text-gray-900 dark:text-wa-text">Locked chat</span>
      </div>

      <div className="flex flex-1 items-center justify-center px-4">
        <div className={`w-full max-w-sm rounded-2xl bg-white p-7 text-center shadow-xl dark:bg-wa-panelDark`} style={shake ? { animation: 'sticker-wiggle 0.15s 3' } : undefined}>
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-50 text-3xl dark:bg-brand-500/20" aria-hidden="true">🔒</span>
          <h2 className="mt-4 text-xl font-semibold text-gray-900 dark:text-wa-text">This chat is locked</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-wa-mutedDark">
            Enter your passkey to open your chat with <strong>{conversation.name}</strong>.
          </p>

          {!resetting ? (
            <form onSubmit={submit} className="mt-5 space-y-3" noValidate>
              <label htmlFor="unlock-passkey" className="sr-only">Passkey</label>
              <input
                id="unlock-passkey"
                ref={inputRef}
                type="password"
                autoComplete="current-password"
                value={passkey}
                onChange={(e) => { setPasskey(e.target.value); setError(''); }}
                disabled={cooldown > 0}
                placeholder={cooldown > 0 ? `Try again in ${cooldown}s` : 'Passkey'}
                aria-invalid={!!error}
                aria-describedby={error ? 'unlock-error' : undefined}
                className="w-full rounded-lg border border-gray-300 px-4 py-3 text-center text-lg tracking-widest text-gray-900 placeholder:text-sm placeholder:tracking-normal placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:disabled:bg-gray-700"
              />
              {error && <p id="unlock-error" role="alert" className="text-sm text-red-500">{error}</p>}
              <button type="submit" disabled={!passkey || busy || cooldown > 0} className="w-full rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-50 dark:focus:ring-offset-wa-panelDark">
                {busy ? 'Checking…' : 'Unlock chat'}
              </button>
              <button type="button" onClick={() => { setResetting(true); setError(''); }} className="text-xs font-semibold text-gray-500 hover:underline dark:text-wa-mutedDark">
                Forgot passkey?
              </button>
            </form>
          ) : (
            <form onSubmit={resetWithPassword} className="mt-5 space-y-3 text-left" noValidate>
              <p className="rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
                Enter your <strong>account password</strong> to remove the passkey. This unlocks <strong>all</strong> chats; you can set a new passkey afterwards.
              </p>
              <label htmlFor="reset-password" className="sr-only">Account password</label>
              <input id="reset-password" ref={inputRef} type="password" autoComplete="current-password" value={accountPassword} onChange={(e) => { setAccountPassword(e.target.value); setError(''); }} placeholder="Account password" className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
              {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
              <div className="flex gap-2">
                <button type="button" onClick={() => { setResetting(false); setError(''); }} className="w-1/3 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800">Back</button>
                <button type="submit" disabled={!accountPassword || busy} className="w-2/3 rounded-lg bg-red-500 py-2.5 text-sm font-semibold text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50">Remove all locks</button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
