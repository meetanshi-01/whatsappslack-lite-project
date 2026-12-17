import React, { useMemo } from 'react';
import { getMessagePreview } from '../utils/messageUtils.js';

function formatPreviewTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function MiniTicks({ status }) {
  if (status === 'pending') return <span aria-label="Sending" className="text-[10px]">🕓</span>;
  const read = status === 'read';
  return (
    <svg viewBox="0 0 18 12" className={`h-3 w-[18px] shrink-0 ${read ? 'text-wa-tick' : 'text-gray-400'}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={read ? 'Read' : 'Delivered'}>
      <path d="M1 6.5l3.2 3.2L10.5 2.5" />
      <path d="M7 9.5l.7.7L14 2.5" />
    </svg>
  );
}

export default function ConversationList({
  conversations,
  searchQuery,
  activeConversationId,
  onSelectConversation,
  birthdayIds,
  lockedIds,
  blockedIds = new Set(),
  emptyHint,
}) {
  // Search by name only — locked chats never leak their messages into search
  const filteredConversations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return conversations;
    return conversations.filter((conversation) => conversation.name.toLowerCase().includes(query));
  }, [conversations, searchQuery]);

  return (
    <nav className="min-h-0 flex-1 overflow-y-auto scrollbar-thin" aria-label="Conversation list">
      {filteredConversations.length === 0 ? (
        <p className="p-6 text-center text-sm text-gray-500 dark:text-wa-mutedDark">
          {searchQuery.trim() ? 'No chats, contacts or messages found.' : emptyHint}
        </p>
      ) : (
        <ul>
          {filteredConversations.map((conversation) => {
            const lastMessage = conversation.messages[conversation.messages.length - 1];
            const isActive = conversation.id === activeConversationId;
            const locked = lockedIds.has(conversation.id);
            const blocked = blockedIds.has(conversation.id);
            const birthdayNames = birthdayIds.get(conversation.id); // string[] of who has a birthday today
            const sender = lastMessage?.sender === 'me'
              ? 'You: '
              : conversation.isGroup && lastMessage?.senderName
              ? `${lastMessage.senderName.split(' ')[0]}: `
              : '';

            return (
              <li key={conversation.id}>
                <button
                  type="button"
                  onClick={() => onSelectConversation(conversation.id)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`flex w-full items-center gap-3 px-3 text-left transition-colors hover:bg-wa-panel focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-500 dark:hover:bg-wa-panelDark ${
                    isActive ? 'bg-wa-panel dark:bg-wa-panelDark' : ''
                  }`}
                >
                  <div className="relative shrink-0 py-3">
                    <span className={`grid h-12 w-12 place-items-center rounded-full bg-brand-500 font-semibold text-white ${conversation.isGroup ? 'text-2xl' : 'text-base'}`}>
                      {conversation.avatar}
                    </span>
                    {conversation.online && !conversation.isGroup && (
                      <span className="absolute bottom-3 right-0 h-3 w-3 rounded-full border-2 border-white bg-brand-400 dark:border-wa-side" aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 border-b border-gray-100 py-3 dark:border-white/5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span className="truncate text-[16px] text-gray-900 dark:text-wa-text">{conversation.name}</span>
                        {blocked && <span className="shrink-0 text-[13px]" role="img" aria-label="Blocked" title="Blocked">🚫</span>}
                        {birthdayNames && !blocked && (
                          <span
                            className="shrink-0 animate-pop-in text-[15px] leading-none"
                            role="img"
                            aria-label={`Birthday today: ${birthdayNames.join(', ')}`}
                            title={`🎂 Birthday today: ${birthdayNames.join(', ')}`}
                          >
                            🎂
                          </span>
                        )}
                      </span>
                      {lastMessage && (
                        <span className={`shrink-0 text-xs ${conversation.unread > 0 ? 'font-medium text-brand-500' : 'text-gray-500 dark:text-wa-mutedDark'}`}>
                          {formatPreviewTime(lastMessage.timestamp)}
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="flex min-w-0 items-center gap-1 truncate text-sm text-gray-500 dark:text-wa-mutedDark">
                        {locked ? (
                          <>
                            <span aria-hidden="true">🔒</span>
                            <span className="truncate">Locked chat</span>
                          </>
                        ) : blocked ? (
                          <span className="truncate">Blocked</span>
                        ) : lastMessage ? (
                          <>
                            {lastMessage.sender === 'me' && lastMessage.type !== 'call' && <MiniTicks status={lastMessage.status} />}
                            <span className="truncate">{`${sender}${getMessagePreview(lastMessage)}`}</span>
                          </>
                        ) : (
                          'No messages yet'
                        )}
                      </p>
                      {!locked && conversation.unread > 0 && (
                        <span className="grid h-5 min-w-[1.25rem] shrink-0 place-items-center rounded-full bg-brand-400 px-1.5 text-xs font-semibold text-white" aria-label={`${conversation.unread} unread`}>
                          {conversation.unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
