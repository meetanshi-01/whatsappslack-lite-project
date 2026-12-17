import React from 'react';
import { findSticker } from '../data/stickers.js';

/** Draws a sticker from its { pack, id } reference. `size` is 'sm' (picker) or 'lg' (in chat). */
export default function StickerView({ sticker, size = 'lg' }) {
  const def = findSticker(sticker.pack, sticker.id);
  if (!def) return <span className="text-xs text-gray-400">Sticker unavailable</span>;

  if (def.text) {
    return (
      <span
        className={`inline-grid place-items-center rounded-2xl bg-gradient-to-br px-3 text-center font-extrabold uppercase leading-tight tracking-wide text-white shadow-md ring-2 ring-white/70 ${def.style} ${def.anim} ${
          size === 'lg' ? 'min-h-[5.5rem] min-w-[8rem] max-w-[11rem] text-2xl' : 'h-14 w-full text-xs'
        }`}
        role="img"
        aria-label={`Sticker: ${def.text}`}
      >
        {def.text}
      </span>
    );
  }

  return (
    <span
      className={`inline-block select-none leading-none drop-shadow-md ${def.anim} ${size === 'lg' ? 'text-7xl' : 'text-4xl'}`}
      role="img"
      aria-label={`Sticker: ${def.label}`}
    >
      {def.emoji}
    </span>
  );
}
