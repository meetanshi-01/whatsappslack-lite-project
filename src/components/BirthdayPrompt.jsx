import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { MIN_BIRTHDATE, formatBirthdate, maxBirthdate, validateBirthdate } from '../utils/birthday.js';

/** One-time nudge for accounts created before birthdays existed (or who skipped it at sign-up). */
export default function BirthdayPrompt({ onDismiss }) {
  const { user, updateProfile } = useAuth();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    ref.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onDismiss();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);

  const save = async (e) => {
    e.preventDefault();
    const check = validateBirthdate(value, { required: true });
    if (!check.ok) return setError(check.error);
    setBusy(true);
    const result = await updateProfile({ birthdate: value });
    setBusy(false);
    if (!result.success) return setError(result.error);
    onDismiss();
  };

  return (
    <div className="fixed inset-0 z-[48] flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm" role="presentation" onMouseDown={onDismiss}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="bday-prompt-title"
        onSubmit={save}
        noValidate
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-sm animate-pop-in rounded-2xl bg-white p-6 text-center shadow-2xl dark:bg-gray-900"
      >
        <span className="text-5xl" aria-hidden="true">🎂</span>
        <h2 id="bday-prompt-title" className="mt-3 text-xl font-bold text-gray-900 dark:text-gray-50">When's your birthday, {user.name.split(' ')[0]}?</h2>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Add it so your contacts get a reminder and see a 🎂 next to your name on your day.</p>

        <label htmlFor="bday-input" className="sr-only">Date of birth</label>
        <input
          id="bday-input"
          ref={ref}
          type="date"
          min={MIN_BIRTHDATE}
          max={maxBirthdate()}
          value={value}
          onChange={(e) => { setValue(e.target.value); setError(''); }}
          aria-invalid={!!error}
          className="mt-4 w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-center text-sm text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
        />
        {value && validateBirthdate(value).ok && <p className="mt-1.5 text-xs font-medium text-brand-600 dark:text-brand-400">{formatBirthdate(value)}</p>}
        {error && <p role="alert" className="mt-2 text-sm text-red-500">{error}</p>}

        <div className="mt-5 flex gap-3">
          <button type="button" onClick={onDismiss} className="w-1/2 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800">Not now</button>
          <button type="submit" disabled={busy || !value} className="w-1/2 rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-50 dark:focus:ring-offset-gray-900">Save</button>
        </div>
      </form>
    </div>
  );
}
