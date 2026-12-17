import React, { useEffect, useRef, useState } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';
import { MIN_BIRTHDATE, ageToday, formatBirthdate, isBirthdayToday, maxBirthdate } from '../utils/birthday.js';
import { formatContactDisplay } from '../utils/phone.js';

export default function ContactInfoModal({ conversation, onClose, onWish, isBlocked, onBlock, onUnblock }) {
  const { contacts, updateContact, removeContact } = useSettings();
  const stored = contacts.find((c) => c.id === conversation.id);
  const [name, setName] = useState(conversation.name);
  const [birthday, setBirthday] = useState(stored?.birthday || '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const today = isBirthdayToday(stored?.birthday);
  const dirty = name.trim() !== conversation.name || birthday !== (stored?.birthday || '');

  const save = (e) => {
    e.preventDefault();
    const result = updateContact(conversation.id, { name, birthday });
    if (!result.success) return setError(result.error);
    setError('');
    setSaved(true);
  };

  const field = 'w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100';

  return (
    <div className="fixed inset-0 z-[56] flex items-center justify-center bg-black/50 p-0 backdrop-blur-sm sm:p-4" onMouseDown={onClose} role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="contact-info-title" onMouseDown={(e) => e.stopPropagation()} className="flex h-full w-full max-w-md animate-pop-in flex-col overflow-hidden bg-white shadow-2xl dark:bg-gray-900 sm:h-auto sm:max-h-[92vh] sm:rounded-3xl">
        <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <h2 id="contact-info-title" className="text-lg font-bold text-gray-900 dark:text-gray-50">Contact info</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800">✕</button>
        </header>

        <form onSubmit={save} noValidate className="min-h-0 flex-1 space-y-5 overflow-y-auto scrollbar-thin p-5">
          <div className="flex flex-col items-center text-center">
            <span className="relative grid h-24 w-24 place-items-center rounded-full bg-brand-500 text-3xl font-semibold text-white">
              {conversation.avatar}
              {today && <span className="absolute -right-1 -top-1 animate-bounce text-3xl" role="img" aria-label="Birthday today">🎂</span>}
            </span>
            <p className="mt-3 text-lg font-semibold text-gray-900 dark:text-gray-50">{conversation.name}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{stored?.contact ? formatContactDisplay(stored.contact) : 'Saved contact'}</p>
          </div>

          {today && !isBlocked && (
            <div className="flex items-center gap-3 rounded-2xl bg-amber-50 p-3.5 dark:bg-amber-500/10">
              <span className="text-2xl" aria-hidden="true">🎉</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">It's their birthday today!</p>
                <p className="text-xs text-amber-800/80 dark:text-amber-200/70">{ageToday(stored.birthday) > 0 ? `Turning ${ageToday(stored.birthday)}. ` : ''}Send them some wishes.</p>
              </div>
              <button type="button" onClick={() => { onWish(); onClose(); }} className="shrink-0 rounded-full bg-brand-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500">Wish</button>
            </div>
          )}

          <div>
            <label htmlFor="ci-name" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
            <input id="ci-name" type="text" value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setSaved(false); setError(''); }} className={field} />
          </div>

          <div>
            <label htmlFor="ci-bday" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Birthday <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input id="ci-bday" type="date" min={MIN_BIRTHDATE} max={maxBirthday()} value={birthday} onChange={(e) => { setBirthday(e.target.value); setSaved(false); setError(''); }} className={field} />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {birthday ? formatBirthdate(birthday) : "You'll get a reminder and a 🎂 on their chat on their birthday."}
            </p>
          </div>

          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

          <div className="flex items-center gap-3">
            <button type="submit" disabled={!dirty} className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-50 dark:focus:ring-offset-gray-900">Save changes</button>
            {saved && <span role="status" className="animate-pop-in text-sm font-medium text-green-600 dark:text-green-400">✓ Saved</span>}
          </div>

          <div className="rounded-2xl border border-gray-200 p-4 dark:border-gray-700">
            {isBlocked ? (
              <button type="button" onClick={onUnblock} className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">✅ Unblock {conversation.name.split(' ')[0]}</button>
            ) : (
              <button type="button" onClick={onBlock} className="text-sm font-semibold text-red-600 hover:underline dark:text-red-400">🚫 Block {conversation.name.split(' ')[0]}</button>
            )}
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {isBlocked ? 'You blocked this contact. They can’t message or call you.' : 'Blocked contacts can’t message or call you.'}
            </p>
          </div>

          <div className="rounded-2xl border border-red-200 p-4 dark:border-red-900/50">
            {confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => { removeContact(conversation.id); onClose(); }} className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500">Yes, delete contact</button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">Cancel</button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm font-semibold text-red-600 hover:underline dark:text-red-400">Delete contact</button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function maxBirthday() {
  return maxBirthdate();
}
