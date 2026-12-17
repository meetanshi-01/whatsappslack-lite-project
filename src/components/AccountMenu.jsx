import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';
import { formatContactDisplay } from '../utils/phone.js';

/** WhatsApp-style account switcher: tap your avatar to switch, add or log out of accounts. */
export default function AccountMenu({ onOpenProfile }) {
  const { user, deviceAccounts, switchAccount, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => rootRef.current && !rootRef.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const others = deviceAccounts.filter((a) => a.id !== user.id);

  const handleLogout = (all = false) => {
    setOpen(false);
    const result = logout({ all });
    if (result === 'out') navigate('/login', { replace: true });
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account: ${user.name}. Switch account`}
        title="Switch account"
        className="relative block rounded-full focus:outline-none focus:ring-2 focus:ring-brand-500"
      >
        <Avatar avatar={user.avatar} name={user.name} size="h-10 w-10" text="text-sm" fallbackClass="bg-brand-500 text-white" />
        {others.length > 0 && (
          <span className="absolute -bottom-0.5 -right-0.5 grid h-4 min-w-[1rem] place-items-center rounded-full border-2 border-wa-panel bg-brand-500 px-0.5 text-[9px] font-bold text-white dark:border-wa-panelDark" aria-hidden="true">
            {others.length + 1}
          </span>
        )}
      </button>

      {open && (
        <div role="menu" aria-label="Accounts" className="absolute left-0 top-full z-40 mt-2 w-72 animate-pop-in overflow-hidden rounded-xl border border-gray-200 bg-white py-1.5 shadow-2xl dark:border-gray-700 dark:bg-wa-panelDark">
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onOpenProfile(); }} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none dark:hover:bg-white/5 dark:focus:bg-white/5">
            <Avatar avatar={user.avatar} name={user.name} size="h-11 w-11" text="text-base" fallbackClass="bg-brand-500 text-white" />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-gray-900 dark:text-wa-text">{user.name}</span>
                <span className="shrink-0 rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">Active</span>
              </span>
              <span className="block truncate text-xs text-gray-500 dark:text-wa-mutedDark">{formatContactDisplay(user.contact)}</span>
              <span className="block truncate text-xs text-gray-400">{user.bio || 'Edit profile'}</span>
            </span>
          </button>

          {others.length > 0 && (
            <>
              <p className="px-4 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">Switch to</p>
              {others.map((acc) => (
                <button
                  key={acc.key}
                  type="button"
                  role="menuitem"
                  onClick={() => { setOpen(false); switchAccount(acc.key); }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50 focus:bg-gray-50 focus:outline-none dark:hover:bg-white/5 dark:focus:bg-white/5"
                >
                  <Avatar avatar={acc.avatar} name={acc.name} size="h-9 w-9" text="text-xs" fallbackClass="bg-gray-400 text-white" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-gray-900 dark:text-wa-text">{acc.name}</span>
                    <span className="block truncate text-xs text-gray-500 dark:text-wa-mutedDark">{formatContactDisplay(acc.contact)}</span>
                  </span>
                </button>
              ))}
            </>
          )}

          <div className="my-1.5 border-t border-gray-100 dark:border-white/10" />
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); navigate('/login', { state: { addAccount: true } }); }}
            className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-gray-800 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none dark:text-wa-text dark:hover:bg-white/5 dark:focus:bg-white/5"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gray-100 text-lg text-gray-600 dark:bg-white/10 dark:text-wa-text" aria-hidden="true">＋</span>
            Add account
          </button>
          <button type="button" role="menuitem" onClick={() => handleLogout(false)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50 focus:bg-red-50 focus:outline-none dark:text-red-400 dark:hover:bg-red-500/10 dark:focus:bg-red-500/10">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-base dark:bg-red-500/10" aria-hidden="true">⎋</span>
            Log out{others.length > 0 ? ` of ${user.name.split(' ')[0]}` : ''}
          </button>
          {others.length > 0 && (
            <button type="button" role="menuitem" onClick={() => handleLogout(true)} className="w-full px-4 py-2 pl-16 text-left text-xs font-medium text-gray-500 hover:underline focus:outline-none dark:text-wa-mutedDark">
              Log out of all accounts
            </button>
          )}
        </div>
      )}
    </div>
  );
}
