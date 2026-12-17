import React from 'react';
import useNow from '../hooks/useNow.js';

function timeLeft(ms) {
  const mins = Math.max(0, Math.ceil(ms / 60000));
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    return `${h} h${mins % 60 ? ` ${mins % 60} min` : ''} left`;
  }
  return `${mins} min left`;
}

/**
 * Always-visible reminder while you're sharing live location, with a Stop button —
 * so you can end sharing at any moment, from any chat.
 */
export default function LiveShareBanner({ active, nameOf, onStop, onStopAll, onOpenChat }) {
  const now = useNow(active.length > 0, 15000);
  if (active.length === 0) return null;

  const single = active.length === 1 ? active[0] : null;

  return (
    <div className="flex shrink-0 items-center gap-3 bg-brand-600 px-4 py-2 text-white" role="status" aria-live="polite">
      <span className="relative flex h-3 w-3 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/70" />
        <span className="relative inline-flex h-3 w-3 rounded-full bg-white" />
      </span>
      <p className="min-w-0 flex-1 truncate text-sm">
        {single ? (
          <>
            <strong>Sharing live location</strong> with{' '}
            <button type="button" onClick={() => onOpenChat(single.convId)} className="font-semibold underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-white/70">
              {nameOf(single.convId)}
            </button>
            <span className="text-white/80"> · {timeLeft(single.expiresAt - now)}</span>
          </>
        ) : (
          <>
            <strong>Sharing live location</strong> in {active.length} chats
          </>
        )}
      </p>
      <button
        type="button"
        onClick={single ? () => onStop(single.id) : onStopAll}
        className="shrink-0 rounded-full bg-white px-4 py-1 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-white/70"
      >
        {single ? 'Stop sharing' : 'Stop all'}
      </button>
    </div>
  );
}
