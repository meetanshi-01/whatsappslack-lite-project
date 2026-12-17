import React, { useEffect, useRef, useState } from 'react';
import EmojiPicker from './EmojiPicker.jsx';
import StickerView from './StickerView.jsx';
import { GIFS, STICKER_PACKS } from '../data/stickers.js';

const GIPHY_KEY = 'wsl_giphy_key';

function readKey() {
  try {
    return localStorage.getItem(GIPHY_KEY) || '';
  } catch {
    return '';
  }
}

/** Optional: live GIF search through the user's own free GIPHY API key. */
async function giphy(key, query) {
  const base = query
    ? `https://api.giphy.com/v1/gifs/search?q=${encodeURIComponent(query)}&`
    : 'https://api.giphy.com/v1/gifs/trending?';
  const res = await fetch(`${base}api_key=${encodeURIComponent(key)}&limit=24&rating=pg-13`);
  if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? 'GIPHY rejected that API key.' : 'GIPHY is unavailable right now.');
  const json = await res.json();
  return (json.data || []).map((g) => ({
    id: `giphy-${g.id}`,
    label: g.title || 'GIF',
    preview: g.images.fixed_height_small?.url || g.images.fixed_height.url,
    url: g.images.fixed_height.url,
    remote: true,
  }));
}

function GifTab({ onGif }) {
  const [query, setQuery] = useState('');
  const [key, setKey] = useState(readKey);
  const [keyDraft, setKeyDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [remote, setRemote] = useState(null); // null = not searching
  const [status, setStatus] = useState('');

  // Live search (debounced) when a GIPHY key is connected; otherwise filter the built-in set
  useEffect(() => {
    if (!key) return undefined;
    let cancelled = false;
    setStatus('loading');
    const t = setTimeout(async () => {
      try {
        const results = await giphy(key, query.trim());
        if (!cancelled) { setRemote(results); setStatus(results.length ? '' : 'empty'); }
      } catch (err) {
        if (!cancelled) { setRemote(null); setStatus(err.message || 'Could not load GIFs.'); }
      }
    }, query ? 350 : 0);
    return () => { cancelled = true; clearTimeout(t); };
  }, [key, query]);

  const q = query.trim().toLowerCase();
  const local = GIFS.filter((g) => !q || g.label.toLowerCase().includes(q) || g.tags.includes(q));
  const items = key && remote ? remote : local.map((g) => ({ ...g, preview: g.url }));

  const saveKey = (e) => {
    e.preventDefault();
    const k = keyDraft.trim();
    try { localStorage.setItem(GIPHY_KEY, k); } catch { /* ignore */ }
    setKey(k);
    setShowKey(false);
    setKeyDraft('');
  };
  const removeKey = () => {
    try { localStorage.removeItem(GIPHY_KEY); } catch { /* ignore */ }
    setKey('');
    setRemote(null);
    setStatus('');
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-3 pt-2.5">
        <label htmlFor="gif-search" className="sr-only">Search GIFs</label>
        <input
          id="gif-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={key ? 'Search GIPHY…' : 'Search GIFs (try “birthday”, “lol”, “thanks”)…'}
          className="min-w-0 flex-1 rounded-lg bg-gray-100 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-wa-panelDark dark:text-wa-text"
        />
        <button type="button" onClick={() => (key ? removeKey() : setShowKey((v) => !v))} className="shrink-0 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
          {key ? 'Disconnect GIPHY' : 'Connect GIPHY'}
        </button>
      </div>

      {showKey && !key && (
        <form onSubmit={saveKey} className="mx-3 mt-2 rounded-lg bg-amber-50 p-2.5 text-xs text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">
          <p>
            Search millions of GIFs: paste your free API key from <strong>developers.giphy.com</strong>. It's saved only in this browser.
          </p>
          <div className="mt-2 flex gap-2">
            <input aria-label="GIPHY API key" value={keyDraft} onChange={(e) => setKeyDraft(e.target.value)} placeholder="GIPHY API key" className="min-w-0 flex-1 rounded-md border border-amber-300 bg-white px-2 py-1.5 text-gray-900 dark:bg-gray-900 dark:text-gray-100" />
            <button type="submit" disabled={!keyDraft.trim()} className="rounded-md bg-brand-500 px-3 py-1.5 font-semibold text-white disabled:opacity-50">Save</button>
          </div>
        </form>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin p-3">
        {status === 'loading' && <p className="py-6 text-center text-sm text-gray-500" role="status">Loading GIFs…</p>}
        {status === 'empty' && <p className="py-6 text-center text-sm text-gray-500">No GIFs found.</p>}
        {status && status !== 'loading' && status !== 'empty' && <p role="alert" className="mb-2 text-center text-xs text-red-500">{status} Showing built-in GIFs instead.</p>}
        {items.length === 0 && !status && <p className="py-6 text-center text-sm text-gray-500">No GIFs match “{query}”.</p>}
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {items.map((g) => (
            <li key={g.id}>
              <button
                type="button"
                onClick={() => onGif(g)}
                aria-label={`Send GIF: ${g.label}`}
                className="group relative block w-full overflow-hidden rounded-lg bg-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-wa-panelDark"
              >
                <img src={g.preview || g.url} alt={g.label} loading="lazy" className="aspect-square w-full object-cover transition-transform group-hover:scale-105" />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-center text-[11px] text-gray-400">Have your own GIF? Attach it with the 📎 button.</p>
      </div>
    </div>
  );
}

function StickerTab({ onSticker }) {
  const [packId, setPackId] = useState(STICKER_PACKS[0].id);
  const pack = STICKER_PACKS.find((p) => p.id === packId);
  return (
    <div className="flex h-full flex-col">
      <div className="flex gap-1 overflow-x-auto px-3 pt-2.5" role="tablist" aria-label="Sticker packs">
        {STICKER_PACKS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === packId}
            onClick={() => setPackId(p.id)}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 ${
              p.id === packId ? 'bg-brand-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-wa-panelDark dark:text-wa-text'
            }`}
          >
            <span aria-hidden="true">{p.icon}</span>
            {p.name}
          </button>
        ))}
      </div>
      <ul className="grid min-h-0 flex-1 grid-cols-4 content-start gap-2 overflow-y-auto scrollbar-thin p-3 sm:grid-cols-6 lg:grid-cols-8">
        {pack.stickers.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onSticker({ pack: pack.id, id: s.id })}
              aria-label={`Send sticker: ${s.label || s.text}`}
              className="grid h-16 w-full place-items-center rounded-xl p-1 transition-colors hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-wa-panelDark"
            >
              <StickerView sticker={{ pack: pack.id, id: s.id }} size="sm" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TABS = [
  { key: 'emoji', label: 'Emoji', icon: '😊' },
  { key: 'gif', label: 'GIF', icon: '🎞️' },
  { key: 'sticker', label: 'Stickers', icon: '🎭' },
];

/** WhatsApp-style panel: Emoji | GIF | Stickers. */
export default function ExpressionPanel({ onEmoji, onGif, onSticker, onClose }) {
  const [tab, setTab] = useState('emoji');
  const rootRef = useRef(null);

  useEffect(() => {
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target) && !e.target.closest('[data-emoji-toggle]')) onClose();
    };
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label="Emoji, GIFs and stickers"
      className="absolute inset-x-0 bottom-full z-30 flex h-[19rem] animate-pop-in flex-col overflow-hidden border-t border-gray-200 bg-white shadow-2xl dark:border-gray-700 dark:bg-wa-side"
    >
      <div className="flex shrink-0 border-b border-gray-100 dark:border-gray-800" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`flex flex-1 items-center justify-center gap-1.5 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-500 ${
              tab === t.key
                ? 'border-b-2 border-brand-500 text-brand-600 dark:text-brand-400'
                : 'text-gray-500 hover:bg-gray-50 dark:text-wa-mutedDark dark:hover:bg-wa-panelDark'
            }`}
          >
            <span aria-hidden="true">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1">
        {tab === 'emoji' && <EmojiPicker embedded onSelect={onEmoji} onClose={onClose} />}
        {tab === 'gif' && <GifTab onGif={onGif} />}
        {tab === 'sticker' && <StickerTab onSticker={onSticker} />}
      </div>
    </div>
  );
}
