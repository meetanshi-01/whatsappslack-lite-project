/**
 * Chat-lock passkey: stored only as a salted PBKDF2-SHA-256 hash, never in plain text.
 * (This is a privacy lock for the screen, like WhatsApp's chat lock — not encryption of the data.)
 */
const subtle = globalThis.crypto?.subtle;
const ITERATIONS = 150000;
export const MIN_PASSKEY = 4;
export const MAX_PASSKEY = 32;

export const isLockSupported = () => !!subtle;

const toB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const fromB64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function derive(passkey, salt, iterations) {
  const key = await subtle.importKey('raw', new TextEncoder().encode(passkey), 'PBKDF2', false, ['deriveBits']);
  return subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
}

export function validatePasskey(passkey) {
  if (passkey.length < MIN_PASSKEY) return `Use at least ${MIN_PASSKEY} characters.`;
  if (passkey.length > MAX_PASSKEY) return `Use ${MAX_PASSKEY} characters or fewer.`;
  if (/^(.)\1+$/.test(passkey)) return 'Choose something less repetitive.';
  return '';
}

export async function createPasskeyRecord(passkey) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: toB64(salt), hash: toB64(await derive(passkey, salt, ITERATIONS)), iterations: ITERATIONS };
}

export async function verifyPasskey(passkey, record) {
  if (!record) return false;
  const attempt = new Uint8Array(await derive(passkey, fromB64(record.salt), record.iterations));
  const expected = fromB64(record.hash);
  if (attempt.length !== expected.length) return false;
  let diff = 0; // constant-time compare
  for (let i = 0; i < attempt.length; i += 1) diff |= attempt[i] ^ expected[i];
  return diff === 0;
}
