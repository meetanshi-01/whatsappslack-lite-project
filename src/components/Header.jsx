import React, { useEffect, useRef, useState } from 'react';

const icon = { viewBox: '0 0 24 24', className: 'h-6 w-6', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const btn =
  'grid h-10 w-10 place-items-center rounded-full text-gray-600 transition-colors hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-wa-mutedDark dark:hover:bg-white/10';

function MenuItem({ children, onClick, danger }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-gray-50 focus:bg-gray-50 focus:outline-none dark:hover:bg-white/5 dark:focus:bg-white/5 ${
        danger ? 'text-red-600 dark:text-red-400' : 'text-gray-800 dark:text-wa-text'
      }`}
    >
      {children}
    </button>
  );
}

export default function Header({
  conversation,
  isTyping,
  typingName,
  onBack,
  onVoiceCall,
  onVideoCall,
  onOpenInfo,
  onOpenEncryption,
  verified,
  cryptoStatus,
  birthdayNames,
  isChatLocked,
  onLockChat,
  onLockNow,
  onRemoveLock,
  isBlocked,
  onBlock,
  onUnblock,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onDown = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  useEffect(() => setMenuOpen(false), [conversation?.id]);

  if (!conversation) {
    return <header className="h-[60px] shrink-0 bg-wa-panel dark:bg-wa-panelDark" aria-hidden="true" />;
  }

  const run = (fn) => () => {
    setMenuOpen(false);
    fn();
  };

  const subtitle = isBlocked
    ? 'Blocked'
    : isTyping
    ? `${conversation.isGroup && typingName ? `${typingName.split(' ')[0]} is ` : ''}typing…`
    : birthdayNames
    ? `🎂 Birthday today${conversation.isGroup ? `: ${birthdayNames.join(', ')}` : ''}`
    : conversation.isGroup
    ? `You, ${(conversation.members || []).map((m) => m.name.split(' ')[0]).join(', ')}`
    : conversation.online
    ? 'online'
    : 'offline';

  return (
    <header className="flex h-[60px] shrink-0 items-center gap-2 bg-wa-panel px-3 dark:bg-wa-panelDark">
      <button
        type="button"
        onClick={onBack}
        className="rounded-full p-2 text-gray-600 hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-wa-mutedDark dark:hover:bg-white/10 md:hidden"
        aria-label="Back to chats"
      >
        <svg {...icon} className="h-5 w-5"><path d="M15 5l-7 7 7 7" /></svg>
      </button>

      {/* Avatar + name open the contact / group info */}
      <button
        type="button"
        onClick={onOpenInfo}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left focus:outline-none focus:ring-2 focus:ring-brand-500"
        aria-label={`${conversation.isGroup ? 'Group' : 'Contact'} info: ${conversation.name}`}
      >
        <span className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-500 font-semibold text-white ${conversation.isGroup ? 'text-xl' : 'text-sm'}`}>
          {conversation.avatar}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-base font-medium text-gray-900 dark:text-wa-text">{conversation.name}</span>
            {birthdayNames && (
              <span className="shrink-0 animate-pop-in text-base leading-none" role="img" aria-label="Birthday today" title={`Birthday today: ${birthdayNames.join(', ')}`}>🎂</span>
            )}
            {isChatLocked && <span className="shrink-0 text-xs" role="img" aria-label="Locked chat" title="Locked chat">🔒</span>}
          </span>
          <span className={`block truncate text-[13px] ${isTyping ? 'font-medium text-brand-500' : 'text-gray-500 dark:text-wa-mutedDark'}`}>{subtitle}</span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5">
        {!isBlocked && (
          <>
            <button type="button" onClick={onVideoCall} aria-label={`Video call ${conversation.name}`} title="Video call" className={btn}>
              <svg {...icon}><rect x="2.5" y="6" width="13" height="12" rx="2.5" /><path d="M15.5 10.5l6-3.5v10l-6-3.5" /></svg>
            </button>
            <button type="button" onClick={onVoiceCall} aria-label={`Voice call ${conversation.name}`} title="Voice call" className={btn}>
              <svg {...icon}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" /></svg>
            </button>
          </>
        )}

        <div ref={menuRef} className="relative">
          <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={menuOpen} aria-label="Chat menu" title="Menu" className={btn}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="12" cy="19" r="1.8" /></svg>
          </button>
          {menuOpen && (
            <div role="menu" className="absolute right-0 top-full z-40 mt-1 w-60 animate-pop-in overflow-hidden rounded-xl border border-gray-200 bg-white py-1.5 shadow-2xl dark:border-white/10 dark:bg-wa-panelDark">
              <MenuItem onClick={run(onOpenInfo)}>{conversation.isGroup ? '👥 Group info' : '👤 Contact info'}</MenuItem>
              <MenuItem onClick={run(onOpenEncryption)}>
                {cryptoStatus === 'error' ? '⚠️' : '🔐'} Encryption{verified ? ' · verified ✓' : ''}
              </MenuItem>
              {isChatLocked ? (
                <>
                  <MenuItem onClick={run(onLockNow)}>🔒 Lock now</MenuItem>
                  <MenuItem onClick={run(onRemoveLock)}>🔓 Remove chat lock</MenuItem>
                </>
              ) : (
                <MenuItem onClick={run(onLockChat)}>🔒 Lock chat</MenuItem>
              )}
              {!conversation.isGroup && (
                isBlocked ? (
                  <MenuItem onClick={run(onUnblock)}>✅ Unblock</MenuItem>
                ) : (
                  <MenuItem danger onClick={run(onBlock)}>🚫 Block</MenuItem>
                )
              )}
              <div className="my-1 border-t border-gray-100 dark:border-white/10" />
              <MenuItem onClick={run(onBack)}>✕ Close chat</MenuItem>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
