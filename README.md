# WhatsAppSlack Lite

A React 18 + Vite + Tailwind CSS real-time-style chat app.

## Run it

```bash
npm install
npm run dev
```

Then open the printed local URL (usually http://localhost:5173).

## Build

```bash
npm run build
npm run preview
```

## Notes

- Login with any non-empty username — session is persisted to `localStorage`.
- "Real-time" behavior (typing indicators, replies, pending/sent states) is simulated
  in `src/hooks/useChatSocket.js` with `setTimeout`, all cleaned up on unmount.
- Toggle dark/light mode from the navbar (persisted via `ThemeContext`).

## New in this version
- Redesigned landing page with an animated live-chat demo.
- Welcome pop-up with the user's name after login / sign-up.
- Emoji picker (categories + recents), photo/video/audio/document sharing, and location sharing.
  Note: browsers only allow geolocation on `https://` or `localhost`.
- Contacts: "Add contact" in the sidebar; manage them in Settings → Contacts.
- Voice & video calling (simulated) from the chat header, with call log entries in the chat.
- Settings (gear icon): profile (avatar, name, bio), contacts, notifications, ringtones & message tones.
  Video preview and notifications need `https://` or `localhost`.
- End-to-end encryption (Web Crypto, no extra dependencies): per-user ECDH P-256 identity keys
  (private key non-extractable, kept in IndexedDB), HKDF-SHA-256 key schedule, AES-256-GCM messages and
  attachments, security-code verification, and a "what the server sees" inspector.
  Requires `https://` or `localhost` (Web Crypto is unavailable on plain http). Sending is disabled
  rather than falling back to plaintext. Demo contacts' keys are generated locally (no real second device).
- Group chats: "New group" in the sidebar (name, icon, 2+ members). Group info (rename, add/remove members, delete),
  sender names on messages, group calls screen, and per-member encryption (each message is encrypted separately for
  every member; security codes are shown and verified per member).
- Phone numbers: country-code picker (42 countries, India +91 default) on sign up, log in and add contact. Input accepts digits only,
  caps length per country, rejects impossible first digits, understands pasted "+91…" numbers, and stores numbers as E.164.
  Validation checks the *format* of a mobile number; it cannot confirm the number actually exists.
- WhatsApp-style look & feel: sidebar with your avatar (account switcher), filter chips (All / Unread / Groups / Locked), chat wallpaper,
  green/white bubbles with tails, delivery ticks (clock → grey ✓✓ → blue ✓✓), ⋮ chat menu, round send button, dark mode.
- Birthdays: optional at sign-up, editable in Settings → Profile (existing accounts get a one-time prompt). Add birthdays to contacts
  (Add contact / Contact info). On a contact's birthday you get an in-app notification (+ browser notification/tone if enabled),
  a 🎂 next to their chat in the list and header (groups show it when a member has one), and a "Wish" button that sends text + a birthday GIF.
  Demo data: Priya's birthday is seeded as today so the feature is visible immediately.
- GIFs & stickers: Emoji | GIF | Stickers panel. 16 built-in animated GIFs (public/gifs), 5 sticker packs, optional live GIPHY search
  with your own free API key (stored only in this browser). Everything sent is end-to-end encrypted.
- Chat lock: create a passkey (Settings → Chat lock), lock any chat from its ⋮ menu. Locked chats show "Locked chat", hide content,
  re-lock when you leave the chat or switch tabs, rate-limit wrong attempts, and can be reset with your account password.
  The passkey is stored only as a salted PBKDF2 hash.
- Multiple accounts: tap your avatar → switch, add another account, log out of one or all. Each account keeps its own contacts, settings and keys.
- Tests: `npm install && npm test` runs 10 end-to-end UI tests (jsdom).
- Block: block/unblock from a chat's ⋮ menu, Contact info, or Settings → Blocked. Blocked contacts can't be messaged or called, get no
  replies/calls/birthday reminders, show a 🚫 in the list, and any live location shared with them stops.
- View once: attach photos/videos and switch on "View once". Recipients open it a single time in a full-screen viewer (no download
  controls); afterwards only "Opened" remains. The sender's own copy is dropped too. (A browser can't prevent screenshots/screen recording.)
- Location: choose "Send your current location" or "Share live location" for 30 minutes or 12 hours. Live location updates while you
  move (end-to-end encrypted), shows a banner with a Stop button in every chat, and can be stopped any moment or ends by itself.
  Sharing stops if you close the tab. Location sharing needs https:// or localhost.
- Hosting under a sub-path (GitHub Pages): asset URLs use `import.meta.env.BASE_URL`, so set `base` in vite.config.js.
