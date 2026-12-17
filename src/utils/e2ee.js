/**
 * End-to-end encryption primitives (Web Crypto API — no third-party code).
 *
 *   Identity      ECDH P-256 key pair per user (private key non-extractable)
 *   Key agreement ECDH(myPrivate, theirPublic) → shared secret
 *   Key schedule  HKDF-SHA-256 (salt = both public keys, info = conversation) → AES-256-GCM key
 *   Groups        every member has their own pairwise key with you; a message is
 *                 encrypted separately for each member (fan-out), so the server
 *                 never holds anything it can read
 *   Messages      AES-256-GCM with a fresh random 96-bit IV per message and
 *                 authenticated data binding it to conversation + message id + sender
 *   Verification  "Safety number" = SHA-512 over both public keys, shown as digits
 */
import { keystoreGet, keystoreSet } from './keystore.js';
import { relay } from './relay.js';

const subtle = globalThis.crypto?.subtle;
const ECDH = { name: 'ECDH', namedCurve: 'P-256' };
const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function isE2EESupported() {
  return !!(subtle && globalThis.crypto.getRandomValues);
}

export const UNSUPPORTED_MESSAGE =
  'Encryption needs a secure context. Open the app on https:// or http://localhost.';

/* ------------------------------ encoding ------------------------------ */

function toB64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function fromB64(b64) {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const keyString = (jwk) => `${jwk.x}.${jwk.y}`;
const sortedKeys = (a, b) => [keyString(a), keyString(b)].sort().join('|');
const cleanPublic = (jwk) => ({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y });

/* ------------------------------ identities ------------------------------ */

async function generateIdentity() {
  const pair = await subtle.generateKey(ECDH, true, ['deriveBits']);
  const publicJwk = cleanPublic(await subtle.exportKey('jwk', pair.publicKey));
  const privateJwk = await subtle.exportKey('jwk', pair.privateKey);
  // Re-import as NON-extractable and discard the extractable copy
  const privateKey = await subtle.importKey('jwk', privateJwk, ECDH, false, ['deriveBits']);
  return { privateKey, publicJwk };
}

const identityListeners = new Set();
export function onIdentityChange(fn) {
  identityListeners.add(fn);
  return () => identityListeners.delete(fn);
}

/** Returns this user's identity, creating (and persisting) it on first use. */
export async function ensureIdentity(userId) {
  const slot = `identity:${userId}`;
  let record = await keystoreGet(slot);
  if (!record) {
    record = await generateIdentity();
    await keystoreSet(slot, record);
  }
  return record;
}

/** Replaces the user's identity. All safety numbers change afterwards. */
export async function regenerateIdentity(userId) {
  const record = await generateIdentity();
  await keystoreSet(`identity:${userId}`, record);
  identityListeners.forEach((fn) => fn());
  return record;
}

/**
 * Demo contacts have no second device, so their key pairs are generated on this
 * device and kept per contact. (With a real backend, this would be the key the
 * contact uploaded from their own phone.)
 */
async function ensurePeerIdentity(userId, contactId) {
  const slot = `peer:${userId}:${contactId}`;
  let record = await keystoreGet(slot);
  if (!record) {
    record = await generateIdentity();
    await keystoreSet(slot, record);
  }
  return record;
}

/* ------------------------------ hashing ------------------------------ */

async function digest(algorithm, text) {
  return new Uint8Array(await subtle.digest(algorithm, encoder.encode(text)));
}

/** Short, human-comparable fingerprint of one public key, e.g. "A1B2 C3D4 E5F6 0718". */
export async function keyFingerprint(jwk) {
  const bytes = await digest('SHA-256', keyString(jwk));
  const hex = Array.from(bytes.slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
  return hex.toUpperCase().match(/.{4}/g).join(' ');
}

/** 12 groups of 5 digits, identical on both sides, derived from both public keys. */
export async function safetyNumber(jwkA, jwkB) {
  const bytes = await digest('SHA-512', sortedKeys(jwkA, jwkB));
  const groups = [];
  for (let i = 0; i < 12; i += 1) {
    const n = (bytes[i * 3] << 16) | (bytes[i * 3 + 1] << 8) | bytes[i * 3 + 2];
    groups.push(String(n % 100000).padStart(5, '0'));
  }
  return groups;
}

/* ------------------------------ key agreement ------------------------------ */

async function deriveConversationKey(privateKey, peerPublicJwk, myPublicJwk, conversationId) {
  const peerPublic = await subtle.importKey('jwk', peerPublicJwk, ECDH, true, []);
  const secret = await subtle.deriveBits({ name: 'ECDH', public: peerPublic }, privateKey, 256);
  const hkdfKey = await subtle.importKey('raw', secret, 'HKDF', false, ['deriveKey']);
  const salt = await digest('SHA-256', sortedKeys(myPublicJwk, peerPublicJwk));
  return subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt, info: encoder.encode(`wsl-e2ee-v1|${conversationId}`) },
    hkdfKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/* ------------------------------ AES-GCM ------------------------------ */

// Authenticated data binds a ciphertext to: chat, message id, direction and the counterpart.
const aadFor = (conv, id, from, peer) => encoder.encode(`${conv}|${id}|${from}|${peer}`);

async function seal(key, bytes, aad) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, bytes);
  return { iv: toB64(iv), ct: toB64(ct) };
}

async function open(key, { iv, ct }, aad) {
  const plain = await subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv), additionalData: aad }, key, fromB64(ct));
  return new Uint8Array(plain);
}

/* ------------------------------ sessions ------------------------------ */

/**
 * Builds the encrypted session for one conversation.
 *
 * `peerIds` are the other participants (one for a 1:1 chat, several for a group).
 * `send` / `receive` are the user's side; `peerSend` / `peerReceive` simulate the
 * contacts' devices (using each contact's own key) so the full round trip is real.
 */
export async function createSession(userId, { id: conv, peerIds }) {
  if (!isE2EESupported()) throw new Error(UNSUPPORTED_MESSAGE);
  const ids = peerIds?.length ? peerIds : [conv];
  if (ids.length === 0) throw new Error('This chat has no members to encrypt for.');

  const me = await ensureIdentity(userId);
  const myFingerprint = await keyFingerprint(me.publicJwk);

  const peers = await Promise.all(
    ids.map(async (peerId) => {
      const identity = await ensurePeerIdentity(userId, peerId);
      const [myKey, peerKey, safety, peerFingerprint] = await Promise.all([
        deriveConversationKey(me.privateKey, identity.publicJwk, me.publicJwk, conv),
        deriveConversationKey(identity.privateKey, me.publicJwk, identity.publicJwk, conv),
        safetyNumber(me.publicJwk, identity.publicJwk),
        keyFingerprint(identity.publicJwk),
      ]);
      return { id: peerId, myKey, peerKey, safety, safetyKey: safety.join(''), peerFingerprint };
    })
  );
  const byId = new Map(peers.map((p) => [p.id, p]));
  const findPeer = (peerId) => {
    const peer = byId.get(peerId);
    if (!peer) throw new Error('Unknown participant');
    return peer;
  };

  const encryptJson = async (key, from, id, peerId, payload) => {
    const sealed = await seal(key, encoder.encode(JSON.stringify(payload)), aadFor(conv, id, from, peerId));
    return { v: 1, id, conv, from, peer: peerId, ...sealed, ts: new Date().toISOString() };
  };
  const decryptJson = async (key, env) =>
    JSON.parse(decoder.decode(await open(key, env, aadFor(env.conv, env.id, env.from, env.peer))));

  return {
    conversationId: conv,
    myFingerprint,
    peers: peers.map(({ id, safety, safetyKey, peerFingerprint }) => ({ id, safety, safetyKey, peerFingerprint })),

    /** Encrypt a payload separately for every participant; the relay stores only ciphertext. */
    async send(payload, id) {
      const envelopes = await Promise.all(peers.map((p) => encryptJson(p.myKey, 'me', id, p.id, payload)));
      envelopes.forEach((env) => relay.postMessage(env));
      return envelopes;
    },

    /** A fresh random key for this message's files; it travels inside the encrypted payload. */
    async createAttachmentKey() {
      const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
      return { key, raw: toB64(await subtle.exportKey('raw', key)) };
    },

    /** Encrypt attachment bytes once; the relay only ever stores the ciphertext. */
    async sendAttachment(buffer, id, index, fileKey) {
      const sealed = await seal(fileKey, new Uint8Array(buffer), aadFor(conv, `${id}#${index}`, 'me', 'all'));
      relay.postAttachment({ conv, id: `${id}#${index}`, from: 'me', bytes: Math.ceil((sealed.ct.length * 3) / 4), ts: new Date().toISOString() });
    },

    /** Decrypt an envelope addressed to me (from `env.peer`). */
    receive: (env) => decryptJson(findPeer(env.peer).myKey, env),

    /** Every participant's device decrypting what I sent — proves each of them can read it. */
    async peerReceive(envelopes) {
      const payloads = await Promise.all(envelopes.map((env) => decryptJson(findPeer(env.peer).peerKey, env)));
      return payloads[0];
    },

    /** A participant's device encrypting a message to me with their own key. */
    async peerSend(payload, id, peerId) {
      const peer = findPeer(peerId || peers[0].id);
      const envelope = await encryptJson(peer.peerKey, 'them', id, peer.id, payload);
      relay.postMessage(envelope);
      return envelope;
    },
  };
}
