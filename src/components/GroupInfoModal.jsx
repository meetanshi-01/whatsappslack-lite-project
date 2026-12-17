import React, { useEffect, useRef, useState } from 'react';
import { formatContactDisplay } from '../utils/phone.js';
import { useSettings } from '../context/SettingsContext.jsx';

export default function GroupInfoModal({ group, onClose, onDeleted }) {
  const { contacts, updateGroup, removeContact } = useSettings();
  const stored = contacts.find((c) => c.id === group.id);
  const memberIds = stored?.members || [];
  const members = memberIds.map((id) => contacts.find((c) => c.id === id)).filter(Boolean);
  const candidates = contacts.filter((c) => !c.isGroup && !memberIds.includes(c.id));

  const [name, setName] = useState(group.name);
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

  const run = (result) => {
    if (!result.success) setError(result.error);
    else setError('');
    return result;
  };

  const saveName = (e) => {
    e.preventDefault();
    if (run(updateGroup(group.id, { name })).success) setSaved(true);
  };

  const removeMember = (id) => run(updateGroup(group.id, { members: memberIds.filter((m) => m !== id) }));
  const addMember = (id) => run(updateGroup(group.id, { members: [...memberIds, id] }));

  const deleteGroup = () => {
    removeContact(group.id);
    onDeleted?.();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[56] flex items-center justify-center bg-black/50 p-0 backdrop-blur-sm sm:p-4" onMouseDown={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="group-info-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md animate-pop-in flex-col overflow-hidden bg-white shadow-2xl dark:bg-gray-900 sm:h-auto sm:max-h-[92vh] sm:rounded-3xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <h2 id="group-info-title" className="text-lg font-bold text-gray-900 dark:text-gray-50">Group info</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800">✕</button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto scrollbar-thin p-5">
          <div className="flex flex-col items-center text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-brand-500 text-4xl" aria-hidden="true">{group.avatar}</span>
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">{members.length + 1} participants · 🔒 end-to-end encrypted</p>
          </div>

          <form onSubmit={saveName}>
            <label htmlFor="group-rename" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Group name</label>
            <div className="flex gap-2">
              <input id="group-rename" type="text" value={name} maxLength={40} onChange={(e) => { setName(e.target.value); setSaved(false); setError(''); }} className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100" />
              <button type="submit" disabled={name.trim() === group.name} className="rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-50">Save</button>
            </div>
            {saved && <p role="status" className="mt-1 text-xs font-medium text-green-600 dark:text-green-400">✓ Saved</p>}
          </form>

          <section aria-labelledby="members-heading">
            <h3 id="members-heading" className="mb-2 text-sm font-bold text-gray-900 dark:text-gray-100">Members</h3>
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
              <li className="flex items-center gap-3 px-4 py-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-gray-200 text-xs font-semibold text-gray-600 dark:bg-gray-700 dark:text-gray-200">You</span>
                <span className="flex-1 text-sm font-medium text-gray-900 dark:text-gray-100">You</span>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700 dark:bg-gray-800 dark:text-brand-400">Admin</span>
              </li>
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-500 text-xs font-semibold text-white">{m.avatar}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-gray-900 dark:text-gray-100">{m.name}</span>
                    <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{m.contact ? formatContactDisplay(m.contact) : 'Saved contact'}</span>
                  </span>
                  <button type="button" onClick={() => removeMember(m.id)} disabled={members.length <= 1} aria-label={`Remove ${m.name} from group`} title={members.length <= 1 ? 'A group needs at least one other member' : 'Remove from group'} className="shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-red-900/20">
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="add-members-heading">
            <h3 id="add-members-heading" className="mb-2 text-sm font-bold text-gray-900 dark:text-gray-100">Add people</h3>
            {candidates.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400">Everyone in your contacts is already in this group.</p>
            ) : (
              <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
                {candidates.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-500 text-xs font-semibold text-white">{c.avatar}</span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900 dark:text-gray-100">{c.name}</span>
                    <button type="button" onClick={() => addMember(c.id)} aria-label={`Add ${c.name} to group`} className="shrink-0 rounded-md bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:text-brand-400 dark:hover:bg-gray-700">
                      ＋ Add
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">New members get their own encryption keys for this group automatically.</p>
          </section>

          {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

          <div className="rounded-2xl border border-red-200 p-4 dark:border-red-900/50">
            {confirmDelete ? (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={deleteGroup} className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900">Yes, delete group</button>
                <button type="button" onClick={() => setConfirmDelete(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">Cancel</button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmDelete(true)} className="text-sm font-semibold text-red-600 hover:underline dark:text-red-400">Delete group</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
