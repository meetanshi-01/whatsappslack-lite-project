import React, { useEffect, useRef, useState } from 'react';
import StickerView from './StickerView.jsx';
import LiveLocationCard from './LiveLocationCard.jsx';
import { ViewOnceBubble, ViewOnceViewer } from './ViewOnceMessage.jsx';
import { describeCall, formatFileSize, isEmojiOnly, mapsUrl, osmEmbedUrl } from '../utils/messageUtils.js';

function formatDateLabel(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function groupMessagesByDate(messages) {
  const groups = [];
  let currentLabel = null;
  let currentGroup = null;

  for (const message of messages) {
    const label = formatDateLabel(message.timestamp);
    if (label !== currentLabel) {
      currentLabel = label;
      currentGroup = { label, messages: [] };
      groups.push(currentGroup);
    }
    currentGroup.messages.push(message);
  }
  return groups;
}

const SENDER_COLORS = [
  'text-rose-600 dark:text-rose-400', 'text-blue-600 dark:text-blue-400', 'text-amber-600 dark:text-amber-400',
  'text-purple-600 dark:text-purple-400', 'text-teal-600 dark:text-teal-400', 'text-orange-600 dark:text-orange-400',
];
function senderColor(id = '') {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return SENDER_COLORS[h % SENDER_COLORS.length];
}

/** WhatsApp-style delivery ticks: clock → grey ✓✓ (delivered) → blue ✓✓ (read). */
function Ticks({ status }) {
  if (status === 'pending') {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-gray-500 dark:text-wa-mutedDark" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" role="img" aria-label="Sending">
        <circle cx="8" cy="8" r="6" />
        <path d="M8 4.8V8l2.2 1.4" />
      </svg>
    );
  }
  if (status === 'failed') {
    return <span className="font-semibold text-red-500" role="img" aria-label="Not sent">⚠ Not sent</span>;
  }
  const read = status === 'read';
  return (
    <svg viewBox="0 0 18 12" className={`h-3 w-[18px] ${read ? 'text-wa-tick' : 'text-gray-500 dark:text-wa-mutedDark'}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label={read ? 'Read' : 'Delivered'}>
      <path d="M1 6.5l3.2 3.2L10.5 2.5" />
      <path d="M7 9.5l.7.7L14 2.5" />
    </svg>
  );
}

function Attachment({ attachment, isMine }) {
  if (attachment.kind === 'image') {
    return (
      <a href={attachment.url} target="_blank" rel="noopener noreferrer" className="relative block overflow-hidden rounded-md">
        <img src={attachment.url} alt={attachment.name} className={`w-full object-cover ${attachment.gif ? 'max-h-56 min-w-[11rem]' : 'max-h-72'}`} />
        {attachment.gif && <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white">GIF</span>}
      </a>
    );
  }
  if (attachment.kind === 'video') {
    return <video src={attachment.url} controls preload="metadata" className="max-h-72 w-full rounded-xl bg-black" />;
  }
  if (attachment.kind === 'audio') {
    return (
      <div className="min-w-[200px]">
        <p className="mb-1 truncate text-xs opacity-80">🎵 {attachment.name}</p>
        <audio src={attachment.url} controls className="h-9 w-full" />
      </div>
    );
  }
  return (
    <a
      href={attachment.url}
      download={attachment.name}
      className={`flex items-center gap-3 rounded-xl p-2.5 transition-colors ${
        isMine ? 'bg-black/10 hover:bg-black/20' : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600'
      }`}
    >
      <span className="text-2xl" aria-hidden="true">📄</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{attachment.name}</span>
        <span className="block text-[11px] opacity-70">{formatFileSize(attachment.size)} · Download</span>
      </span>
    </a>
  );
}

function LocationCard({ location, isMine }) {
  return (
    <div className="w-64 max-w-full overflow-hidden rounded-xl">
      <iframe
        title="Shared location"
        src={osmEmbedUrl(location)}
        loading="lazy"
        className="pointer-events-none h-36 w-full border-0"
      />
      <a
        href={mapsUrl(location)}
        target="_blank"
        rel="noopener noreferrer"
        className={`block px-2.5 py-2 text-xs ${
          isMine ? 'bg-black/10 hover:bg-black/20' : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600'
        }`}
      >
        <span className="block text-sm font-semibold">📍 Shared location</span>
        <span className="opacity-75">
          {location.latitude}, {location.longitude} · Open in Maps ↗
        </span>
      </a>
    </div>
  );
}

export default function ChatWindow({ conversation, messages, isTyping, cryptoStatus, onOpenEncryption, liveShares = {}, onStopShare, onViewOnceViewed }) {
  const [viewing, setViewing] = useState(null); // the view-once message being shown right now
  const scrollContainerRef = useRef(null);

  // Auto-scroll to the latest message whenever messages or typing state change
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isTyping]);

  if (!conversation) {
    return (
      <section
        className="flex flex-1 items-center justify-center border-b-[6px] border-brand-400 bg-[#f0f2f5] dark:bg-[#222e35]"
        aria-label="Chat window"
      >
        <div className="max-w-sm px-6 text-center">
          <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-white text-5xl shadow-sm dark:bg-wa-panelDark" aria-hidden="true">💬</span>
          <h2 className="mt-6 text-3xl font-light text-gray-700 dark:text-wa-text">WhatsAppSlack Lite</h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-500 dark:text-wa-mutedDark">
            Send and receive messages, photos, GIFs, stickers and your location. Pick a chat on the left to begin.
          </p>
          <p className="mt-8 flex items-center justify-center gap-1.5 text-xs text-gray-400 dark:text-wa-mutedDark">
            <span aria-hidden="true">🔒</span> End-to-end encrypted
          </p>
        </div>
      </section>
    );
  }

  const groupedMessages = groupMessagesByDate(messages);

  return (
    <section
      className="wa-wallpaper flex min-h-0 flex-1 flex-col"
      aria-label={`Chat with ${conversation.name}`}
    >
      <div
        ref={scrollContainerRef}
        className="min-h-0 flex-1 overflow-y-auto scrollbar-thin px-3 py-4 sm:px-[7%]"
      >
        <button
          type="button"
          onClick={onOpenEncryption}
          className={`mx-auto mb-4 flex max-w-md items-start gap-2 rounded-xl px-4 py-2.5 text-left text-xs leading-relaxed shadow-sm transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 ${
            cryptoStatus === 'error'
              ? 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300'
              : 'bg-[#ffeecd] text-[#54656f] hover:bg-[#fde5b4] dark:bg-[#182229] dark:text-[#ffd279] dark:hover:bg-[#1d2a32]'
          }`}
        >
          <span aria-hidden="true" className="mt-0.5">{cryptoStatus === 'error' ? '⚠️' : '🔒'}</span>
          <span>
            {cryptoStatus === 'error'
              ? 'Secure connection unavailable — sending is disabled. Tap for details.'
              : conversation.isGroup
              ? `Messages, photos, files and locations in ${conversation.name} are end-to-end encrypted. Only the ${(conversation.members?.length || 0) + 1} people in this group can read them. Tap to verify.`
              : `Messages, photos, files and locations in this chat are end-to-end encrypted. Only you and ${conversation.name} can read them. Tap to verify.`}
          </span>
        </button>

        {groupedMessages.map((group) => (
          <div key={group.label}>
            <div className="my-3 flex items-center justify-center">
              <span className="rounded-lg bg-white/95 px-3 py-1 text-xs font-medium uppercase tracking-wide text-gray-500 shadow-sm dark:bg-wa-panelDark dark:text-wa-mutedDark">
                {group.label}
              </span>
            </div>

            {group.messages.map((message, idx) => {
              const isMine = message.sender === 'me';
              const prev = group.messages[idx - 1];
              const startsRun = !prev || prev.sender !== message.sender || prev.type === 'call' || prev.senderId !== message.senderId;
              if (message.type === 'call') {
                return (
                  <div key={message.id} className="my-3 flex justify-center">
                    <span className="inline-flex items-center gap-2 rounded-lg bg-white/95 px-3.5 py-1.5 text-xs font-medium text-gray-600 shadow-sm dark:bg-wa-panelDark dark:text-wa-text">
                      <span aria-hidden="true">{message.call.mode === 'video' ? '🎥' : '📞'}</span>
                      {describeCall(message.call)}
                      <span className="text-gray-400">{formatTime(message.timestamp)}</span>
                    </span>
                  </div>
                );
              }
              const isSticker = !!message.sticker;
              const meta = (
                <div className="mt-0.5 flex items-center justify-end gap-1 pl-3 text-[11px] text-gray-500 dark:text-wa-mutedDark">
                  {message.enc && <span title="End-to-end encrypted" aria-label="End-to-end encrypted" className="text-[10px]">🔒</span>}
                  <span>{formatTime(message.timestamp)}</span>
                  {isMine && <Ticks status={message.status} />}
                </div>
              );

              return (
                <div key={message.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'} ${startsRun ? 'mt-2' : 'mt-0.5'}`}>
                  {isSticker ? (
                    <div className="animate-msg-in px-1 py-1">
                      {conversation.isGroup && !isMine && message.senderName && (
                        <p className={`mb-0.5 truncate px-1 text-xs font-semibold ${senderColor(message.senderId)}`}>{message.senderName}</p>
                      )}
                      <StickerView sticker={message.sticker} />
                      <div className="mt-0.5 rounded-full bg-black/20 px-2 py-0.5 text-white [&_*]:!text-white">{meta}</div>
                    </div>
                  ) : (
                    <div
                      className={`max-w-[85%] animate-msg-in rounded-lg text-[14.5px] leading-snug shadow-[0_1px_0.5px_rgba(11,20,26,0.13)] sm:max-w-[65%] ${
                        message.attachments?.length || message.location || message.liveLocation ? 'p-1' : 'px-2.5 py-1.5'
                      } ${
                        isMine
                          ? `bg-wa-out text-gray-900 dark:bg-wa-outDark dark:text-wa-text ${startsRun ? 'bubble-tail-out rounded-tr-none' : ''}`
                          : `bg-white text-gray-900 dark:bg-wa-panelDark dark:text-wa-text ${startsRun ? 'bubble-tail-in rounded-tl-none' : ''}`
                      }`}
                    >
                      {conversation.isGroup && !isMine && message.senderName && (
                        <p className={`mb-0.5 truncate px-1.5 text-[13px] font-semibold ${senderColor(message.senderId)}`}>{message.senderName}</p>
                      )}
                      {message.location && <LocationCard location={message.location} isMine={isMine} />}
                      {message.liveLocation && (
                        <LiveLocationCard message={message} share={liveShares[message.id]} onStop={onStopShare} isMine={isMine} />
                      )}
                      {message.viewOnce && (
                        <ViewOnceBubble
                          message={message}
                          isMine={isMine}
                          onOpen={(m) => {
                            setViewing(m); // the viewer keeps its own copy…
                            onViewOnceViewed?.(m.id); // …while the message is marked opened and its media dropped
                          }}
                        />
                      )}
                      {!message.viewOnce && message.attachments?.length > 0 && (
                        <div className={`space-y-1 ${message.attachments.length > 1 ? 'min-w-[220px]' : ''}`}>
                          {message.attachments.map((a) => (
                            <Attachment key={a.id} attachment={a} isMine={isMine} />
                          ))}
                        </div>
                      )}
                      {message.text && !(message.viewOnce && !isMine) && (
                        <p
                          className={`whitespace-pre-wrap break-words ${
                            isEmojiOnly(message.text) ? 'text-4xl leading-tight' : ''
                          } ${message.attachments?.length || message.location || message.liveLocation ? 'mt-1 px-1.5' : ''}`}
                        >
                          {message.text}
                        </p>
                      )}
                      <div className={message.attachments?.length || message.location || message.liveLocation ? 'px-1.5 pb-0.5' : ''}>{meta}</div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}

        {isTyping && (
          <div className="mb-2 flex justify-start" aria-live="polite">
            <div className="bubble-tail-in flex items-center gap-1 rounded-lg rounded-tl-none bg-white px-4 py-3 shadow-sm dark:bg-wa-panelDark">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-gray-400" style={{ animationDelay: '0ms' }} />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-gray-400" style={{ animationDelay: '150ms' }} />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-gray-400" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}
      </div>
          {viewing && <ViewOnceViewer message={viewing} onClose={() => setViewing(null)} />}
      </section>
  );
}
