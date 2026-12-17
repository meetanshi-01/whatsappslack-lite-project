export const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB per file
export const MAX_ATTACHMENTS = 10;

export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getAttachmentKind(mime = '') {
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  return 'file';
}

/** Turn a File from <input type="file"> into a message attachment. */
export function fileToAttachment(file) {
  return {
    id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind: getAttachmentKind(file.type),
    name: file.name,
    size: file.size,
    mime: file.type,
    url: URL.createObjectURL(file),
  };
}

export function mapsUrl({ latitude, longitude }) {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

export function osmEmbedUrl({ latitude, longitude }) {
  const dLon = 0.006;
  const dLat = 0.0035;
  const bbox = [longitude - dLon, latitude - dLat, longitude + dLon, latitude + dLat].join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${latitude}%2C${longitude}`;
}

export function formatCallDuration(total = 0) {
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/** Human-readable text for a call log entry, e.g. "Outgoing voice call · 02:31". */
export function describeCall(call) {
  const kind = call.mode === 'video' ? 'video call' : 'voice call';
  const dir = call.direction === 'incoming' ? 'Incoming' : 'Outgoing';
  switch (call.status) {
    case 'completed': return `${dir} ${kind} · ${formatCallDuration(call.duration)}`;
    case 'missed': return `Missed ${kind}`;
    case 'declined': return `Declined ${kind}`;
    default: return `Cancelled ${kind}`;
  }
}

/** Short one-line summary used by the sidebar conversation list. */
export function getMessagePreview(message) {
  if (!message) return '';
  if (message.type === 'call') return `${message.call.mode === 'video' ? '🎥' : '📞'} ${describeCall(message.call)}`;
  if (message.liveLocation) return '📡 Live location';
  if (message.viewOnce) {
    const kind = message.attachments?.[0]?.kind === 'video' ? 'Video' : 'Photo';
    return message.viewOnceOpened || message.viewOnceViewed ? `Opened · ${kind}` : `① ${kind} (view once)`;
  }
  if (message.location) return '📍 Location';
  if (message.sticker) return '🎭 Sticker';
  if (message.attachments?.[0]?.gif) return '🎞️ GIF';
  const first = message.attachments?.[0];
  if (first) {
    const count = message.attachments.length;
    const label =
      first.kind === 'image' ? '📷 Photo'
      : first.kind === 'video' ? '🎥 Video'
      : first.kind === 'audio' ? '🎵 Audio'
      : `📄 ${first.name}`;
    const suffix = count > 1 ? ` (+${count - 1})` : '';
    return message.text ? `${label}${suffix} · ${message.text}` : `${label}${suffix}`;
  }
  return message.text || '';
}

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\u200d|\ufe0f|\s)+$/u;

/** True for short messages made only of emoji (rendered larger, like WhatsApp). */
export function isEmojiOnly(text = '') {
  const t = text.trim();
  if (!t || t.length > 24) return false;
  if (!EMOJI_ONLY.test(t)) return false;
  if (/^[0-9#*\s]+$/.test(t)) return false; // digits are "emoji components" too
  return true;
}
