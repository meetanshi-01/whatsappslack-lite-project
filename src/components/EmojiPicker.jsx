import React, { useEffect, useRef, useState } from 'react';
import { EMOJI_CATEGORIES } from '../data/emojis.js';

const RECENT_KEY = 'wsl_recent_emojis';

function loadRecents() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY));
    return Array.isArray(parsed) ? parsed.slice(0, 16) : [];
  } catch {
    return [];
  }
}

export default function EmojiPicker({ onSelect, onClose, embedded = false }) {
  const [recents, setRecents] = useState(loadRecents);
  const [activeKey, setActiveKey] = useState(() => (loadRecents().length ? 'recent' : 'smileys'));
  const rootRef = useRef(null);

  // Close on outside click or Escape
  useEffect(() => {
    if (embedded) return undefined; // the parent panel handles closing
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target) && !e.target.closest('[data-emoji-toggle]')) {
        onClose();
      }
    };
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose, embedded]);

  const handlePick = (emoji) => {
    onSelect(emoji);
    const next = [emoji, ...recents.filter((e) => e !== emoji)].slice(0, 16);
    setRecents(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* storage unavailable — ignore */
    }
  };

  const tabs = [
    ...(recents.length ? [{ key: 'recent', icon: '🕘', label: 'Recent', emojis: recents }] : []),
    ...EMOJI_CATEGORIES,
  ];
  const active = tabs.find((t) => t.key === activeKey) || tabs[0];

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label="Emoji picker"
      className={embedded ? '' : 'absolute bottom-full left-3 z-30 mb-2 w-[min(20rem,calc(100vw-1.5rem))] animate-pop-in overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-gray-900'}
    >
      <div className="flex border-b border-gray-100 dark:border-gray-800" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={tab.key === active.key}
            aria-label={tab.label}
            title={tab.label}
            onClick={() => setActiveKey(tab.key)}
            className={`flex-1 py-2 text-lg transition-colors ${
              tab.key === active.key
                ? 'border-b-2 border-brand-500 bg-brand-50 dark:bg-gray-800'
                : 'opacity-60 hover:bg-gray-50 hover:opacity-100 dark:hover:bg-gray-800'
            }`}
          >
            {tab.icon}
          </button>
        ))}
      </div>

      <p className="px-3 pt-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">{active.label}</p>
      <div className={`grid ${embedded ? 'h-56 sm:grid-cols-12' : 'h-52'} grid-cols-8 content-start gap-0.5 overflow-y-auto scrollbar-thin p-2`}>
        {active.emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => handlePick(emoji)}
            className="grid aspect-square place-items-center rounded-lg text-xl transition-transform hover:scale-125 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
