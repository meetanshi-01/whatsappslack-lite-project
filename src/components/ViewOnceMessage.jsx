import React, { useEffect, useRef } from 'react';

const OnceIcon = ({ muted }) => (
  <span
    className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 text-sm font-bold leading-none ${
      muted ? 'border-gray-400 text-gray-400 [border-style:dashed]' : 'border-brand-500 text-brand-600 dark:text-brand-400'
    }`}
    aria-hidden="true"
  >
    1
  </span>
);

/**
 * The bubble content for a view-once photo/video.
 * - received & unopened: tap to open (once)
 * - received & opened: "Opened" (media is gone)
 * - sent: shows "View once" and later "Opened" — the sender can't open it either
 */
export function ViewOnceBubble({ message, isMine, onOpen }) {
  const kind = message.attachments?.[0]?.kind === 'video' ? 'Video' : 'Photo';
  const opened = isMine ? !!message.viewOnceOpened : !!message.viewOnceViewed;
  const clickable = !isMine && !opened && !!message.attachments?.[0]?.url;

  const inner = (
    <>
      <OnceIcon muted={opened} />
      <span className="min-w-0 text-left">
        <span className={`block text-[15px] font-medium ${opened ? 'text-gray-500 dark:text-wa-mutedDark' : 'text-gray-900 dark:text-wa-text'}`}>
          {opened ? 'Opened' : kind}
        </span>
        <span className="block text-xs text-gray-500 dark:text-wa-mutedDark">
          {isMine ? (opened ? `${kind} · View once` : 'View once · Not opened yet') : opened ? `${kind} · View once` : 'Tap to view'}
        </span>
      </span>
    </>
  );

  return (
    <div className="px-1.5 py-1">
      {clickable ? (
        <button
          type="button"
          onClick={() => onOpen(message)}
          aria-label={`View once ${kind.toLowerCase()}. Tap to open — it can only be viewed once.`}
          className="flex min-w-[10rem] items-center gap-3 rounded-lg py-1 pr-3 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {inner}
        </button>
      ) : (
        <div className="flex min-w-[10rem] items-center gap-3 py-1 pr-3" aria-label={opened ? `${kind}, view once, opened` : `${kind}, view once`}>
          {inner}
        </div>
      )}
    </div>
  );
}

/** Full-screen viewer. Shown once; closing it leaves only "Opened" behind. */
export function ViewOnceViewer({ message, onClose }) {
  const closeRef = useRef(null);
  const media = message.attachments[0];

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const block = (e) => e.preventDefault();

  return (
    <div className="fixed inset-0 z-[80] flex flex-col bg-black/95 text-white" role="dialog" aria-modal="true" aria-label={`View once ${media.kind}`}>
      <header className="flex shrink-0 items-center justify-between px-4 py-3">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <span className="grid h-6 w-6 place-items-center rounded-full border-2 border-white text-xs font-bold leading-none" aria-hidden="true">1</span>
          View once
        </span>
        <button ref={closeRef} type="button" onClick={onClose} className="rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white">
          Close
        </button>
      </header>

      <div className="flex min-h-0 flex-1 items-center justify-center p-3 select-none" onContextMenu={block}>
        {media.kind === 'video' ? (
          <video
            src={media.url}
            autoPlay
            controls
            controlsList="nodownload noplaybackrate noremoteplayback"
            disablePictureInPicture
            playsInline
            onContextMenu={block}
            className="max-h-full max-w-full rounded-lg"
          />
        ) : (
          <img src={media.url} alt={media.name || 'View once photo'} draggable={false} onContextMenu={block} className="max-h-full max-w-full rounded-lg object-contain" />
        )}
      </div>

      <footer className="shrink-0 px-4 pb-5 pt-2 text-center">
        {message.text && <p className="mb-2 text-sm">{message.text}</p>}
        <p className="text-xs text-white/60">This {media.kind} disappears when you close it. You won't be able to open it again.</p>
      </footer>
    </div>
  );
}
