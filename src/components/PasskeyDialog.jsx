import React, { useEffect, useRef, useState } from 'react';
import { MAX_PASSKEY, MIN_PASSKEY, createPasskeyRecord, isLockSupported, validatePasskey, verifyPasskey } from '../utils/lock.js';

const input =
  'w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100';

/**
 * Create or change the chat-lock passkey.
 * mode "set": new passkey. mode "change": must enter the current one first.
 */
export default function PasskeyDialog({ mode = 'set', currentRecord, onSave, onClose }) {
  const [current, setCurrent] = useState('');
  const [passkey, setPasskey] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const firstRef = useRef(null);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    if (!isLockSupported()) return setError('Chat lock needs a secure context. Open the app on https:// or localhost.');
    if (mode === 'change' && !(await verifyPasskey(current, currentRecord))) return setError('Your current passkey is incorrect.');
    const problem = validatePasskey(passkey);
    if (problem) return setError(problem);
    if (passkey !== confirm) return setError('The passkeys do not match.');
    setBusy(true);
    try {
      onSave(await createPasskeyRecord(passkey));
    } catch {
      setError('Could not save the passkey. Please try again.');
      setBusy(false);
    }
  };

  const type = show ? 'text' : 'password';

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm" onMouseDown={onClose} role="presentation">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="passkey-title"
        onSubmit={submit}
        noValidate
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-sm animate-pop-in rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900"
      >
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-50 text-xl dark:bg-brand-500/20" aria-hidden="true">🔒</span>
          <div>
            <h2 id="passkey-title" className="text-lg font-bold text-gray-900 dark:text-gray-50">{mode === 'change' ? 'Change passkey' : 'Create a passkey'}</h2>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
              You'll enter it to open locked chats. Use {MIN_PASSKEY}–{MAX_PASSKEY} characters you'll remember.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3.5">
          {mode === 'change' && (
            <div>
              <label htmlFor="pk-current" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Current passkey</label>
              <input id="pk-current" ref={firstRef} type={type} autoComplete="current-password" value={current} onChange={(e) => { setCurrent(e.target.value); setError(''); }} className={input} />
            </div>
          )}
          <div>
            <label htmlFor="pk-new" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{mode === 'change' ? 'New passkey' : 'Passkey'}</label>
            <input id="pk-new" ref={mode === 'set' ? firstRef : undefined} type={type} autoComplete="new-password" maxLength={MAX_PASSKEY} value={passkey} onChange={(e) => { setPasskey(e.target.value); setError(''); }} className={input} />
          </div>
          <div>
            <label htmlFor="pk-confirm" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Confirm passkey</label>
            <input id="pk-confirm" type={type} autoComplete="new-password" maxLength={MAX_PASSKEY} value={confirm} onChange={(e) => { setConfirm(e.target.value); setError(''); }} className={input} />
          </div>
          <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="h-4 w-4 accent-brand-500" /> Show passkey
          </label>
        </div>

        <p className="mt-3 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
          If you forget it, you can reset it with your account password — but that removes the lock from all chats.
        </p>

        {error && <p role="alert" className="mt-3 text-sm text-red-500">{error}</p>}

        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onClose} className="w-1/3 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800">Cancel</button>
          <button type="submit" disabled={busy} className="w-2/3 rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-60 dark:focus:ring-offset-gray-900">
            {busy ? 'Saving…' : 'Save passkey'}
          </button>
        </div>
      </form>
    </div>
  );
}
