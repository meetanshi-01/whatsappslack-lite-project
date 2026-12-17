import React, { useState } from 'react';
import ConversationList from './ConversationList.jsx';
import AccountMenu from './AccountMenu.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'groups', label: 'Groups' },
  { key: 'locked', label: 'Locked' },
];

function HeaderButton({ label, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid h-10 w-10 place-items-center rounded-full text-gray-600 transition-colors hover:bg-black/5 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-wa-mutedDark dark:hover:bg-white/10"
    >
      {children}
    </button>
  );
}

const iconProps = { viewBox: '0 0 24 24', className: 'h-[22px] w-[22px]', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export default function Sidebar({
  conversations,
  activeConversationId,
  onSelectConversation,
  searchQuery,
  onSearchChange,
  onAddContact,
  onNewGroup,
  onOpenSettings,
  birthdayIds,
  lockedIds,
  blockedIds,
  className = '',
}) {
  const { theme, toggleTheme } = useTheme();
  const [filter, setFilter] = useState('all');

  const visible = conversations.filter((c) => {
    if (filter === 'unread') return c.unread > 0;
    if (filter === 'groups') return c.isGroup;
    if (filter === 'locked') return lockedIds.has(c.id);
    return true;
  });

  return (
    <aside
      className={`flex h-full min-h-0 flex-col border-r border-gray-200 bg-white dark:border-white/10 dark:bg-wa-side ${className}`}
      aria-label="Conversations sidebar"
    >
      {/* Top bar: your avatar (account switcher) + actions */}
      <div className="flex shrink-0 items-center justify-between bg-wa-panel px-3 py-2.5 dark:bg-wa-panelDark">
        <AccountMenu onOpenProfile={() => onOpenSettings('profile')} />
        <div className="flex items-center gap-0.5">
          <HeaderButton label="Add contact" onClick={onAddContact}>
            <svg {...iconProps}><circle cx="10" cy="8" r="3.6" /><path d="M3.5 20c0-3.6 2.9-6.5 6.5-6.5s6.5 2.9 6.5 6.5" /><path d="M19 8v6M16 11h6" /></svg>
          </HeaderButton>
          <HeaderButton label="New group" onClick={onNewGroup}>
            <svg {...iconProps}><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M16 5.2a3.2 3.2 0 010 5.6M18 14.4c1.9.9 3 2.8 3 5.6" /></svg>
          </HeaderButton>
          <HeaderButton label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme}>
            {theme === 'dark' ? (
              <svg {...iconProps}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            ) : (
              <svg {...iconProps}><path d="M20.5 14.5A8.5 8.5 0 119.5 3.5a7 7 0 0011 11z" /></svg>
            )}
          </HeaderButton>
          <HeaderButton label="Settings" onClick={() => onOpenSettings('profile')}>
            <svg {...iconProps}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></svg>
          </HeaderButton>
        </div>
      </div>

      {/* Search + filter chips */}
      <div className="shrink-0 px-3 pb-2 pt-2">
        <label htmlFor="conversation-search" className="sr-only">Search conversations</label>
        <div className="relative">
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-gray-500 dark:text-wa-mutedDark" aria-hidden="true">
            <svg {...iconProps} className="h-4 w-4"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          </span>
          <input
            id="conversation-search"
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search or start a new chat"
            className="w-full rounded-lg border-0 bg-wa-panel py-2 pl-10 pr-3 text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-500/60 dark:bg-wa-panelDark dark:text-wa-text dark:placeholder:text-wa-mutedDark"
          />
        </div>
        <div className="mt-2 flex gap-1.5 overflow-x-auto" role="tablist" aria-label="Filter chats">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                filter === f.key
                  ? 'bg-brand-100 text-brand-800 dark:bg-brand-500/25 dark:text-brand-200'
                  : 'bg-wa-panel text-gray-600 hover:bg-gray-200 dark:bg-wa-panelDark dark:text-wa-mutedDark dark:hover:bg-white/10'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <ConversationList
        conversations={visible}
        searchQuery={searchQuery}
        activeConversationId={activeConversationId}
        onSelectConversation={onSelectConversation}
        birthdayIds={birthdayIds}
        lockedIds={lockedIds}
        blockedIds={blockedIds}
        emptyHint={
          filter === 'all'
            ? 'No contacts yet. Tap the add-contact icon to start chatting.'
            : filter === 'locked'
            ? 'No locked chats. Open a chat and choose “Lock chat” from its menu.'
            : `No ${filter} chats.`
        }
      />
    </aside>
  );
}
