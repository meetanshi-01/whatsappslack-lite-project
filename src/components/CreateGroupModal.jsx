import React, { useEffect, useRef, useState } from 'react';
import { formatContactDisplay } from '../utils/phone.js';
import { useSettings } from '../context/SettingsContext.jsx';

export const GROUP_ICONS = ['👥', '🎨', '💼', '🎓', '🏠', '⚽', '🎮', '🍕', '✈️', '🎵', '📚', '🚀'];

const inputClass =
  'w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100';

export default function CreateGroupModal({ onClose, onCreated, onAddContact }) {
  const { contacts, createGroup } = useSettings();
  const people = contacts.filter((c) => !c.isGroup);

  const [name, setName] = useState('');
  const [icon, setIcon] = useState(GROUP_ICONS[0]);
  const [selected, setSelected] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setError('');
  };

  const visible = people.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()));

  const handleSubmit = (e) => {
    e.preventDefault();
    const result = createGroup({ name, avatar: icon, memberIds: selected });
    if (!result.success) return setError(result.error);
    onCreated?.(result.group);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-0 backdrop-blur-sm sm:p-4" onMouseDown={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-group-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md animate-pop-in flex-col overflow-hidden bg-white shadow-2xl dark:bg-gray-900 sm:h-auto sm:max-h-[92vh] sm:rounded-3xl"
      >
        <header className="flex shrink-0 items-start justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <div>
            <h2 id="new-group-title" className="text-lg font-bold text-gray-900 dark:text-gray-50">New group</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">Chat with several people at once — end-to-end encrypted.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800">✕</button>
        </header>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto scrollbar-thin p-5">
            <div className="flex items-end gap-3">
              <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-500 text-2xl" aria-hidden="true">{icon}</span>
              <div className="min-w-0 flex-1">
                <label htmlFor="group-name" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Group name</label>
                <input id="group-name" ref={nameRef} type="text" value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="e.g. Weekend Trip" autoComplete="off" className={inputClass} />
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">Group icon</p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Group icon">
                {GROUP_ICONS.map((emoji) => (
                  <button key={emoji} type="button" onClick={() => setIcon(emoji)} aria-pressed={icon === emoji} aria-label={`Use ${emoji}`} className={`grid h-9 w-9 place-items-center rounded-lg text-lg transition hover:scale-110 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800 ${icon === emoji ? 'bg-brand-50 ring-2 ring-brand-500 dark:bg-gray-800' : ''}`}>
                    {emoji}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Add members</p>
                <span className="text-xs text-gray-400">{selected.length} selected</span>
              </div>

              {people.length < 2 ? (
                <div className="rounded-2xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                  You need at least 2 contacts to make a group.
                  <button type="button" onClick={() => { onClose(); onAddContact?.(); }} className="mt-2 block w-full font-semibold text-brand-600 hover:underline dark:text-brand-400">
                    ＋ Add a contact
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor="member-search" className="sr-only">Search contacts</label>
                  <input id="member-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search contacts…" className={`${inputClass} mb-2`} />
                  <ul className="max-h-56 divide-y divide-gray-100 overflow-y-auto scrollbar-thin rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
                    {visible.length === 0 && <li className="p-4 text-center text-sm text-gray-500">No matches.</li>}
                    {visible.map((c) => {
                      const checked = selected.includes(c.id);
                      return (
                        <li key={c.id}>
                          <label className="flex cursor-pointer items-center gap-3 px-3.5 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800">
                            <input type="checkbox" checked={checked} onChange={() => toggle(c.id)} className="h-4 w-4 accent-brand-500" />
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-500 text-xs font-semibold text-white">{c.avatar}</span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-medium text-gray-900 dark:text-gray-100">{c.name}</span>
                              <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{c.contact ? formatContactDisplay(c.contact) : 'Saved contact'}</span>
                            </span>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>

            {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
          </div>

          <div className="flex shrink-0 gap-3 border-t border-gray-200 p-4 dark:border-gray-700">
            <button type="button" onClick={onClose} className="w-1/3 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800">Cancel</button>
            <button type="submit" className="w-2/3 rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900">Create group</button>
          </div>
        </form>
      </div>
    </div>
  );
}
