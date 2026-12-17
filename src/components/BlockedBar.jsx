import React from 'react';

/** Replaces the message box in a chat with someone you blocked. */
export default function BlockedBar({ name, onUnblock }) {
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 bg-wa-panel px-4 py-3 dark:bg-wa-panelDark" role="region" aria-label="Blocked contact">
      <p className="flex min-w-0 items-center gap-2 text-sm text-gray-600 dark:text-wa-mutedDark">
        <span aria-hidden="true">🚫</span>
        <span>You blocked <strong className="text-gray-900 dark:text-wa-text">{name}</strong>. Unblock to send a message or call.</span>
      </p>
      <button type="button" onClick={onUnblock} className="shrink-0 rounded-full bg-brand-500 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-wa-panelDark">
        Unblock
      </button>
    </div>
  );
}
