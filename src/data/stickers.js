import { asset } from '../utils/assets.js';

/**
 * Built-in sticker packs and GIFs.
 * Stickers are sent as a tiny reference ({ pack, id }) and drawn by <StickerView>,
 * so they stay crisp at any size. GIFs are real animated .gif files in /public/gifs.
 */
export const STICKER_PACKS = [
  {
    id: 'reactions',
    icon: '😂',
    name: 'Reactions',
    stickers: [
      { id: 'lol', emoji: '😂', anim: 'sticker-wiggle', label: 'Laughing' },
      { id: 'love', emoji: '😍', anim: 'sticker-pop', label: 'Love' },
      { id: 'cool', emoji: '😎', anim: 'sticker-hop', label: 'Cool' },
      { id: 'party', emoji: '🥳', anim: 'sticker-hop', label: 'Party' },
      { id: 'cry', emoji: '😭', anim: 'sticker-wiggle', label: 'Crying' },
      { id: 'mindblown', emoji: '🤯', anim: 'sticker-pop', label: 'Mind blown' },
      { id: 'think', emoji: '🤔', anim: 'sticker-wiggle', label: 'Thinking' },
      { id: 'angry', emoji: '😡', anim: 'sticker-pop', label: 'Angry' },
      { id: 'sleepy', emoji: '😴', anim: 'sticker-hop', label: 'Sleepy' },
      { id: 'shy', emoji: '🥺', anim: 'sticker-pop', label: 'Pleading' },
      { id: 'wink', emoji: '😉', anim: 'sticker-wiggle', label: 'Wink' },
      { id: 'shock', emoji: '😱', anim: 'sticker-pop', label: 'Shocked' },
    ],
  },
  {
    id: 'love',
    icon: '❤️',
    name: 'Love',
    stickers: [
      { id: 'heart', emoji: '❤️', anim: 'sticker-pop', label: 'Heart' },
      { id: 'sparkle', emoji: '💖', anim: 'sticker-pop', label: 'Sparkling heart' },
      { id: 'kiss', emoji: '😘', anim: 'sticker-hop', label: 'Kiss' },
      { id: 'hug', emoji: '🤗', anim: 'sticker-wiggle', label: 'Hug' },
      { id: 'rose', emoji: '🌹', anim: 'sticker-wiggle', label: 'Rose' },
      { id: 'ring', emoji: '💍', anim: 'sticker-spin', label: 'Ring' },
      { id: 'couple', emoji: '💑', anim: 'sticker-pop', label: 'Couple' },
      { id: 'letter', emoji: '💌', anim: 'sticker-hop', label: 'Love letter' },
    ],
  },
  {
    id: 'celebrate',
    icon: '🎉',
    name: 'Celebrate',
    stickers: [
      { id: 'cake', emoji: '🎂', anim: 'sticker-hop', label: 'Birthday cake' },
      { id: 'tada', emoji: '🎉', anim: 'sticker-wiggle', label: 'Party popper' },
      { id: 'balloon', emoji: '🎈', anim: 'sticker-hop', label: 'Balloon' },
      { id: 'gift', emoji: '🎁', anim: 'sticker-wiggle', label: 'Gift' },
      { id: 'trophy', emoji: '🏆', anim: 'sticker-pop', label: 'Trophy' },
      { id: 'fireworks', emoji: '🎆', anim: 'sticker-pop', label: 'Fireworks' },
      { id: 'champagne', emoji: '🍾', anim: 'sticker-wiggle', label: 'Champagne' },
      { id: 'crown', emoji: '👑', anim: 'sticker-hop', label: 'Crown' },
    ],
  },
  {
    id: 'animals',
    icon: '🐶',
    name: 'Animals',
    stickers: [
      { id: 'dog', emoji: '🐶', anim: 'sticker-wiggle', label: 'Dog' },
      { id: 'cat', emoji: '🐱', anim: 'sticker-pop', label: 'Cat' },
      { id: 'panda', emoji: '🐼', anim: 'sticker-hop', label: 'Panda' },
      { id: 'fox', emoji: '🦊', anim: 'sticker-wiggle', label: 'Fox' },
      { id: 'unicorn', emoji: '🦄', anim: 'sticker-hop', label: 'Unicorn' },
      { id: 'frog', emoji: '🐸', anim: 'sticker-hop', label: 'Frog' },
      { id: 'octopus', emoji: '🐙', anim: 'sticker-wiggle', label: 'Octopus' },
      { id: 'penguin', emoji: '🐧', anim: 'sticker-wiggle', label: 'Penguin' },
    ],
  },
  {
    id: 'text',
    icon: '💬',
    name: 'Say it',
    stickers: [
      { id: 'ok', text: 'OK!', style: 'from-green-400 to-emerald-600', anim: 'sticker-pop' },
      { id: 'lolt', text: 'LOL', style: 'from-yellow-400 to-orange-500', anim: 'sticker-wiggle' },
      { id: 'omg', text: 'OMG!', style: 'from-pink-500 to-rose-600', anim: 'sticker-pop' },
      { id: 'thanks', text: 'THANKS', style: 'from-sky-400 to-blue-600', anim: 'sticker-hop' },
      { id: 'brb', text: 'BRB', style: 'from-purple-500 to-indigo-600', anim: 'sticker-wiggle' },
      { id: 'gm', text: 'GOOD MORNING', style: 'from-amber-300 to-orange-500', anim: 'sticker-hop' },
      { id: 'gn', text: 'GOOD NIGHT', style: 'from-slate-600 to-indigo-900', anim: 'sticker-hop' },
      { id: 'noway', text: 'NO WAY!', style: 'from-red-500 to-orange-600', anim: 'sticker-pop' },
      { id: 'congrats', text: 'CONGRATS!', style: 'from-fuchsia-500 to-purple-600', anim: 'sticker-wiggle' },
      { id: 'miss', text: 'MISS YOU', style: 'from-rose-400 to-pink-600', anim: 'sticker-pop' },
    ],
  },
];

export function findSticker(packId, id) {
  const pack = STICKER_PACKS.find((p) => p.id === packId);
  return pack?.stickers.find((s) => s.id === id) || null;
}

export const GIFS = [
  { id: 'lol', label: 'LOL', tags: 'laugh funny haha lol joke' },
  { id: 'love', label: 'Love it', tags: 'love heart like adore' },
  { id: 'party', label: 'Party', tags: 'party celebrate fun' },
  { id: 'wow', label: 'Wow', tags: 'wow shock surprise mind blown' },
  { id: 'thumbsup', label: 'Nice', tags: 'thumbs up good nice yes ok approve' },
  { id: 'crying', label: 'So sad', tags: 'cry sad tears sorry' },
  { id: 'fire', label: "It's fire", tags: 'fire hot lit awesome' },
  { id: 'clap', label: 'Bravo', tags: 'clap applause bravo well done congrats' },
  { id: 'thinking', label: 'Hmmm', tags: 'think thinking hmm confused' },
  { id: 'hello', label: 'Hello', tags: 'hello hi hey wave greeting' },
  { id: 'birthday', label: 'Happy birthday', tags: 'birthday bday cake happy' },
  { id: 'thanks', label: 'Thank you', tags: 'thanks thank you please pray' },
  { id: 'dance', label: 'Dance', tags: 'dance party music fun' },
  { id: 'ok', label: 'Perfect', tags: 'ok perfect great fine' },
  { id: 'sleepy', label: 'Good night', tags: 'sleep night tired bed' },
  { id: 'cool', label: 'Cool', tags: 'cool sunglasses chill' },
].map((g) => ({ ...g, url: asset(`gifs/${g.id}.gif`) }));
