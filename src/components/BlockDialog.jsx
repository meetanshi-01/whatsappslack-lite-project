import React, { useEffect, useRef } from 'react';

/** Confirmation before blocking someone. */
export default function BlockDialog({ name, onConfirm, onClose }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[78] flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm" onMouseDown={onClose} role="presentation">
      <div role="alertdialog" aria-modal="true" aria-labelledby="block-title" aria-describedby="block-desc" onMouseDown={(e) => e.stopPropagation()} className="w-full max-w-sm animate-pop-in rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-red-50 text-xl dark:bg-red-500/15" aria-hidden="true">🚫</span>
          <div>
            <h2 id="block-title" className="text-lg font-bold text-gray-900 dark:text-gray-50">Block {name}?</h2>
            <p id="block-desc" className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Blocked contacts can't message or call you, and you can't message or call them. Your chat history stays, and any live location you're sharing with them stops.
            </p>
          </div>
        </div>
        <ul className="mt-3 space-y-1 rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-white/5 dark:text-gray-400">
          <li>• They aren't told that you blocked them.</li>
          <li>• You won't get their birthday reminders.</li>
          <li>• You can unblock them any time from the chat or Settings.</li>
        </ul>
        <div className="mt-5 flex gap-3">
          <button ref={cancelRef} type="button" onClick={onClose} className="w-1/2 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800">Cancel</button>
          <button type="button" onClick={onConfirm} className="w-1/2 rounded-lg bg-red-500 py-2.5 text-sm font-semibold text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900">Block</button>
        </div>
      </div>
    </div>
  );
}
