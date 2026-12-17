import React, { useState, useRef, useEffect } from 'react';
import ExpressionPanel from './ExpressionPanel.jsx';
import LocationShareSheet from './LocationShareSheet.jsx';
import {
  MAX_ATTACHMENTS,
  MAX_FILE_SIZE,
  fileToAttachment,
  formatFileSize,
} from '../utils/messageUtils.js';


function SmileIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8 14s1.5 2.5 4 2.5S16 14 16 14" />
      <path d="M9 9.5h.01M15 9.5h.01" strokeWidth="2.4" />
    </svg>
  );
}

function ClipIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l8.9-8.9a3.7 3.7 0 015.2 5.2l-8.9 8.9a1.8 1.8 0 01-2.6-2.6l8.2-8.2" />
    </svg>
  );
}

const iconBtn =
  'grid h-10 w-10 shrink-0 place-items-center rounded-full text-gray-500 transition-colors hover:bg-black/5 hover:text-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-wa-mutedDark dark:hover:bg-white/10 dark:hover:text-brand-400';

export default function MessageInput({ onSend, onStartLive, inputRef, secure = true, secureError = '' }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [pending, setPending] = useState([]); // attachments waiting to be sent
  const [showLocation, setShowLocation] = useState(false);
  const [viewOnce, setViewOnce] = useState(false); // send the pending photos/videos as "view once"

  const mediaInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const attachRef = useRef(null);
  const pendingRef = useRef(pending);
  pendingRef.current = pending;

  // Close attach menu on outside click / Escape
  useEffect(() => {
    if (!showAttach) return undefined;
    const onDown = (e) => {
      if (attachRef.current && !attachRef.current.contains(e.target) && !e.target.closest('[data-attach-toggle]')) {
        setShowAttach(false);
      }
    };
    const onKey = (e) => e.key === 'Escape' && setShowAttach(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [showAttach]);

  // Release object URLs of unsent attachments if the input unmounts (e.g. chat switched)
  useEffect(
    () => () => pendingRef.current.forEach((a) => URL.revokeObjectURL(a.url)),
    []
  );

  const insertEmoji = (emoji) => {
    const el = inputRef?.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + emoji + text.slice(end));
    setError('');
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      const pos = start + emoji.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleFiles = (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = ''; // allow re-selecting the same file
    if (!files.length) return;

    const room = MAX_ATTACHMENTS - pending.length;
    const accepted = [];
    let problem = '';

    for (const file of files) {
      if (accepted.length >= room) {
        problem = `You can attach up to ${MAX_ATTACHMENTS} files at once.`;
        break;
      }
      if (file.size > MAX_FILE_SIZE) {
        problem = `"${file.name}" is larger than ${formatFileSize(MAX_FILE_SIZE)} and was skipped.`;
        continue;
      }
      accepted.push(fileToAttachment(file));
    }

    if (accepted.length) setPending((prev) => [...prev, ...accepted]);
    setError(problem);
    setShowAttach(false);
    inputRef?.current?.focus();
  };

  const canViewOnce = pending.length > 0 && pending.every((a) => (a.kind === 'image' || a.kind === 'video') && !a.gif);
  const viewOnceOn = viewOnce && canViewOnce;

  const removePending = (id) => {
    setPending((prev) => {
      const target = prev.find((a) => a.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((a) => a.id !== id);
    });
  };

  const openLocationSheet = () => {
    setShowAttach(false);
    setError('');
    if (!secure) return setError(secureError || 'Setting up a secure connection… try again in a moment.');
    setShowLocation(true);
  };

  /** GIFs travel as image attachments (built-in ones are encrypted like any file). */
  const sendGif = (gif) => {
    if (!secure) return setError(secureError || 'Setting up a secure connection… try again in a moment.');
    onSend({
      attachments: [
        {
          id: `gif-${Date.now()}`,
          kind: 'image',
          name: `${gif.label}.gif`,
          mime: 'image/gif',
          size: gif.size || 0,
          url: gif.url,
          gif: true,
          remote: !!gif.remote,
        },
      ],
    });
    setShowEmoji(false);
  };

  const sendSticker = (sticker) => {
    if (!secure) return setError(secureError || 'Setting up a secure connection… try again in a moment.');
    onSend({ sticker });
    setShowEmoji(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!secure) {
      setError(secureError || 'Setting up a secure connection… try again in a moment.');
      return;
    }
    const trimmed = text.trim();
    if (!trimmed && pending.length === 0) {
      setError('Type a message or attach something before sending.');
      return;
    }
    onSend({ text: trimmed, attachments: pending, viewOnce: viewOnceOn });
    setText('');
    setViewOnce(false);
    setPending([]); // URLs now belong to the sent message — don't revoke
    setError('');
    setShowEmoji(false);
    inputRef?.current?.focus();
  };

  const handleChange = (e) => {
    setText(e.target.value);
    if (error) setError('');
  };

  const menuItem =
    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-500 dark:text-gray-200 dark:hover:bg-gray-800';

  return (
    <footer className="relative shrink-0 bg-wa-panel px-3 py-2.5 dark:bg-wa-panelDark">
      {/* Pending attachment tray */}
      {pending.length > 0 && canViewOnce && (
        <div className="mb-2 flex items-center justify-between gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={viewOnceOn}
            onClick={() => setViewOnce((v) => !v)}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 ${
              viewOnceOn
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-white/20 dark:bg-transparent dark:text-wa-text dark:hover:bg-white/5'
            }`}
          >
            <span className={`grid h-5 w-5 place-items-center rounded-full border-2 text-[11px] font-bold leading-none ${viewOnceOn ? 'border-white' : 'border-current'}`} aria-hidden="true">1</span>
            View once
          </button>
          <p className="min-w-0 truncate text-xs text-gray-500 dark:text-wa-mutedDark" aria-live="polite">
            {viewOnceOn ? 'Disappears after they open it.' : 'Off — they can open it anytime.'}
          </p>
        </div>
      )}

      {pending.length > 0 && (
        <ul className="mb-3 flex gap-2 overflow-x-auto scrollbar-thin pb-1" aria-label="Attachments to send">
          {pending.map((a) => (
            <li key={a.id} className="relative h-20 w-20 shrink-0 animate-pop-in overflow-hidden rounded-xl border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
              {a.kind === 'image' && <img src={a.url} alt={a.name} className="h-full w-full object-cover" />}
              {a.kind === 'video' && <video src={a.url} muted className="h-full w-full object-cover" />}
              {(a.kind === 'audio' || a.kind === 'file') && (
                <div className="flex h-full flex-col items-center justify-center gap-1 p-1 text-center">
                  <span className="text-2xl" aria-hidden="true">{a.kind === 'audio' ? '🎵' : '📄'}</span>
                  <span className="w-full truncate text-[10px] text-gray-600 dark:text-gray-300">{a.name}</span>
                </div>
              )}
              {a.kind === 'video' && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 text-[10px] text-white">▶</span>}
              {viewOnceOn && <span className="absolute bottom-1 right-1 grid h-5 w-5 place-items-center rounded-full border-2 border-white bg-black/60 text-[10px] font-bold text-white" aria-hidden="true">1</span>}
              <button
                type="button"
                onClick={() => removePending(a.id)}
                aria-label={`Remove ${a.name}`}
                className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/60 text-xs text-white hover:bg-black/80 focus:outline-none focus:ring-2 focus:ring-white"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}

      {showEmoji && (
        <ExpressionPanel
          onEmoji={insertEmoji}
          onGif={sendGif}
          onSticker={sendSticker}
          onClose={() => setShowEmoji(false)}
        />
      )}

      {showAttach && (
        <div ref={attachRef} role="menu" aria-label="Attach" className="absolute bottom-full left-14 z-30 mb-2 w-56 animate-pop-in rounded-2xl border border-gray-200 bg-white p-1.5 shadow-2xl dark:border-gray-700 dark:bg-gray-900 sm:left-16">
          <button type="button" role="menuitem" className={menuItem} onClick={() => mediaInputRef.current?.click()}>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-purple-100 text-lg dark:bg-purple-900/40" aria-hidden="true">🖼️</span>
            Photos &amp; videos
          </button>
          <button type="button" role="menuitem" className={menuItem} onClick={() => fileInputRef.current?.click()}>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-blue-100 text-lg dark:bg-blue-900/40" aria-hidden="true">📄</span>
            Document
          </button>
          <button type="button" role="menuitem" className={menuItem} onClick={openLocationSheet}>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-red-100 text-lg dark:bg-red-900/40" aria-hidden="true">📍</span>
            Location
          </button>
        </div>
      )}

      <input ref={mediaInputRef} type="file" accept="image/*,video/*,audio/*" multiple hidden onChange={handleFiles} />
      <input ref={fileInputRef} type="file" multiple hidden onChange={handleFiles} />

      <form onSubmit={handleSubmit} className="flex items-center gap-1.5" noValidate>
        <button
          type="button"
          data-emoji-toggle
          onClick={() => { setShowEmoji((v) => !v); setShowAttach(false); }}
          aria-label="Emoji, GIFs and stickers"
          aria-expanded={showEmoji}
          className={`${iconBtn} ${showEmoji ? 'text-brand-600 dark:text-brand-400' : ''}`}
        >
          <SmileIcon />
        </button>
        <button
          type="button"
          data-attach-toggle
          onClick={() => { setShowAttach((v) => !v); setShowEmoji(false); }}
          aria-label="Attach photo, video, document or location"
          aria-expanded={showAttach}
          aria-haspopup="menu"
          className={iconBtn}
        >
          <ClipIcon />
        </button>

        <div className="flex-1">
          <label htmlFor="message-input" className="sr-only">
            Type a message
          </label>
          <input
            id="message-input"
            ref={inputRef}
            type="text"
            value={text}
            onChange={handleChange}
            placeholder={!secure ? (secureError ? 'Secure connection unavailable' : 'Setting up secure connection…') : pending.length ? 'Add a caption…' : 'Type a message'}
            disabled={!secure}
            aria-invalid={!!error}
            aria-describedby={error ? 'message-input-error' : undefined}
            className="w-full rounded-lg border-0 bg-white px-4 py-2.5 text-[15px] text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/60 disabled:opacity-60 dark:bg-[#2a3942] dark:text-wa-text dark:placeholder:text-wa-mutedDark"
          />
        </div>
        <button
          type="submit"
          disabled={!secure}
          aria-label="Send message"
          title="Send"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-500 text-white transition-colors hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-wa-panelDark"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
            <path d="M3.4 20.4l17.45-7.48a1 1 0 000-1.84L3.4 3.6a.99.99 0 00-1.39.91L2 9.12c0 .5.37.93.87.99L17 12 2.87 13.88c-.5.07-.87.5-.87 1l.01 4.61c0 .71.73 1.2 1.39.91z" />
          </svg>
        </button>
      </form>
      {error && (
        <p id="message-input-error" role="alert" className="mt-1 pl-3 text-xs text-red-500">
          {error}
        </p>
      )}
      {showLocation && (
        <LocationShareSheet
          onClose={() => setShowLocation(false)}
          onSendCurrent={(coords) => onSend({ location: coords })}
          onStartLive={(args) => onStartLive?.(args)}
        />
      )}
    </footer>
  );
}
