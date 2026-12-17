import React from 'react';
import { getInitials } from '../utils/avatar.js';

export const AVATAR_COLORS = [
  'from-emerald-400 to-teal-600',
  'from-sky-400 to-blue-600',
  'from-violet-400 to-purple-600',
  'from-pink-400 to-rose-600',
  'from-amber-400 to-orange-600',
  'from-lime-400 to-green-600',
  'from-fuchsia-400 to-pink-600',
  'from-slate-500 to-gray-700',
];

export const AVATAR_EMOJIS = [
  '😎', '🤩', '😄', '🥳', '🤠', '🦊', '🐼', '🐯',
  '🦁', '🐸', '🐙', '🦄', '🐧', '🦉', '🐶', '🐱',
  '🚀', '🎸', '🎨', '⚽', '🌈', '🔥', '🌸', '👑',
];

/** Renders a user's avatar: uploaded photo, emoji-on-color, or initials. */
export default function Avatar({ avatar, name, size = 'h-8 w-8', text = 'text-xs', className = '', fallbackClass = 'bg-white/20 text-white' }) {
  const base = `grid shrink-0 place-items-center overflow-hidden rounded-full ${size} ${className}`;

  if (avatar?.type === 'image' && avatar.image) {
    return <img src={avatar.image} alt={name ? `${name}'s avatar` : 'Avatar'} className={`${base} object-cover`} />;
  }
  if (avatar?.type === 'emoji' && avatar.emoji) {
    return (
      <span className={`${base} bg-gradient-to-br ${avatar.color || AVATAR_COLORS[0]} ${text}`} role="img" aria-label={name ? `${name}'s avatar` : 'Avatar'}>
        <span style={{ fontSize: '1.15em' }}>{avatar.emoji}</span>
      </span>
    );
  }
  return (
    <span className={`${base} ${fallbackClass} font-semibold ${text}`} aria-hidden="true">
      {getInitials(name)}
    </span>
  );
}
