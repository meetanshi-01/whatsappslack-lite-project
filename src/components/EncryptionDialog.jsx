import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { relay } from '../utils/relay.js';
import { formatFileSize } from '../utils/messageUtils.js';

function useRelayEntries(conversationId) {
  const all = useSyncExternalStore(relay.subscribe, relay.getSnapshot);
  return all.filter((e) => e.conv === conversationId).slice(isGroup ? -9 : -6).reverse();
}

function Step({ n, title, text }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-700 dark:bg-gray-800 dark:text-brand-400">{n}</span>
      <p className="text-sm text-gray-600 dark:text-gray-300">
        <strong className="text-gray-900 dark:text-gray-100">{title}</strong> — {text}
      </p>
    </li>
  );
}

export default function EncryptionDialog({ conversation, session, status, error, verifiedMap, keyChanged, onToggleVerified, onClose }) {
  const closeRef = useRef(null);
  const entries = useRelayEntries(conversation.id);
  const [showServer, setShowServer] = useState(false);
  const [copied, setCopied] = useState('');
  const isGroup = !!conversation.isGroup;
  const people = isGroup ? conversation.members || [] : [{ id: conversation.id, name: conversation.name }];
  const nameOf = (id) => people.find((p) => p.id === id)?.name || conversation.name;

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const copyNumber = async (peer) => {
    try {
      await navigator.clipboard.writeText(peer.safety.join(' '));
      setCopied(peer.id);
      setTimeout(() => setCopied(''), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="fixed inset-0 z-[56] flex items-center justify-center bg-black/50 p-0 backdrop-blur-sm sm:p-4" onMouseDown={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="enc-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-lg animate-pop-in flex-col overflow-hidden bg-white shadow-2xl dark:bg-gray-900 sm:h-auto sm:max-h-[92vh] sm:rounded-3xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <h2 id="enc-title" className="text-lg font-bold text-gray-900 dark:text-gray-50">🔒 End-to-end encryption</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800">✕</button>
        </header>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto scrollbar-thin p-5">
          {status === 'error' ? (
            <div className="rounded-2xl bg-red-50 p-4 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300" role="alert">
              <p className="font-semibold">Secure connection unavailable</p>
              <p className="mt-1">{error}</p>
              <p className="mt-2 text-xs">For your safety, messages are never sent unencrypted, so sending is disabled in this chat.</p>
            </div>
          ) : status !== 'ready' || !session ? (
            <p className="text-sm text-gray-500" role="status">Setting up secure connection…</p>
          ) : (
            <>
              <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                Messages, photos, files and locations you send to <strong className="text-gray-900 dark:text-gray-100">{conversation.name}</strong> are
                locked on your device before they leave it
                {isGroup ? ` — separately for each of the ${people.length} other members, with a key only you and that member share` : ''}. The server only ever handles scrambled data it cannot read.
              </p>

              {keyChanged && (
                <div role="alert" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-200">
                  <p className="font-semibold">⚠️ Security code changed</p>
                  <p className="mt-1">The encryption keys for this chat are different from last time, so verification was reset. Compare the new code with {conversation.name} before trusting it.</p>
                </div>
              )}

              {/* Security codes */}
              <section aria-labelledby="safety-heading">
                <h3 id="safety-heading" className="text-sm font-bold text-gray-900 dark:text-gray-100">
                  {isGroup ? 'Security codes for each member' : 'Security code'}
                </h3>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  To make sure no one is intercepting {isGroup ? 'this group' : 'this chat'}, check that {isGroup ? 'each code matches the one on that member\'s device' : `this code matches the one on ${conversation.name}'s device`} — in person or on a call.
                </p>
                <div className="mt-3 space-y-3">
                  {session.peers.map((peer) => {
                    const verified = !!verifiedMap[peer.id];
                    return (
                      <div key={peer.id} className="rounded-2xl border border-gray-200 p-3.5 dark:border-gray-700">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{isGroup ? nameOf(peer.id) : 'Code with ' + conversation.name}</p>
                          {verified && <span className="shrink-0 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-900/40 dark:text-green-300">✓ Verified</span>}
                        </div>
                        <div className="mt-2 grid grid-cols-3 gap-x-3 gap-y-1.5 rounded-xl bg-gray-50 p-3 text-center font-mono text-sm font-semibold tracking-wider text-gray-900 dark:bg-gray-800 dark:text-gray-100 sm:text-base" aria-label={`Security code for ${nameOf(peer.id)}: ${peer.safety.join(' ')}`}>
                          {peer.safety.map((g, i) => <span key={i}>{g}</span>)}
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button type="button" onClick={() => onToggleVerified(peer.id, !verified)} className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${verified ? 'border border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800' : 'bg-brand-500 text-white hover:bg-brand-600'}`}>
                            {verified ? 'Remove verification' : 'Mark as verified'}
                          </button>
                          <button type="button" onClick={() => copyNumber(peer)} className="rounded-lg border border-gray-300 px-3.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800">
                            {copied === peer.id ? '✓ Copied' : 'Copy code'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* How it works */}
              <section aria-labelledby="how-heading">
                <h3 id="how-heading" className="text-sm font-bold text-gray-900 dark:text-gray-100">How it works</h3>
                <ol className="mt-3 space-y-3">
                  <Step n="1" title="Key pair" text="Your device creates a private key that never leaves it, and a public key that others use to reach you." />
                  <Step n="2" title="Shared secret" text={`You and ${conversation.name} each combine your private key with the other's public key and arrive at the same secret (ECDH P-256).`} />
                  <Step n="3" title="Locked messages" text="Each message is sealed with AES-256-GCM using a fresh random value. Any change to it is detected and rejected." />
                </ol>
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl bg-gray-50 p-3 text-xs dark:bg-gray-800">
                  <dt className="text-gray-500">Your key</dt><dd className="font-mono text-gray-800 dark:text-gray-200">{session.myFingerprint}</dd>
                  {session.peers.map((peer) => (
                    <React.Fragment key={peer.id}>
                      <dt className="text-gray-500">{nameOf(peer.id).split(' ')[0]}'s key</dt>
                      <dd className="font-mono text-gray-800 dark:text-gray-200">{peer.peerFingerprint}</dd>
                    </React.Fragment>
                  ))}
                </dl>
              </section>

              {/* What the server sees */}
              <section aria-labelledby="server-heading">
                <button type="button" onClick={() => setShowServer((v) => !v)} aria-expanded={showServer} className="flex w-full items-center justify-between rounded-xl bg-gray-50 px-4 py-3 text-left text-sm font-semibold text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700">
                  <span id="server-heading">👁️ What the server sees</span>
                  <span aria-hidden="true">{showServer ? '▲' : '▼'}</span>
                </button>
                {showServer && (
                  <div className="mt-2 space-y-2">
                    {entries.length === 0 ? (
                      <p className="px-1 text-xs text-gray-500">Send a message in this chat, then reopen this panel to see what the relay stored.</p>
                    ) : (
                      entries.map((e) => (
                        <div key={`${e.kind}-${e.id}-${e.from}-${e.peer}`} className="rounded-xl border border-gray-200 p-3 text-xs dark:border-gray-700">
                          <div className="flex items-center justify-between text-gray-500">
                            <span>{e.kind === 'attachment' ? '↑ From you · encrypted file' : e.from === 'me' ? `↑ To ${nameOf(e.peer).split(' ')[0]} · encrypted message` : `↓ From ${nameOf(e.peer).split(' ')[0]} · encrypted message`}</span>
                            <span>{formatFileSize(e.bytes)}</span>
                          </div>
                          {e.kind === 'message' ? (
                            <p className="mt-1.5 break-all font-mono text-[11px] leading-snug text-gray-700 dark:text-gray-300">{e.ct.slice(0, 96)}{e.ct.length > 96 ? '…' : ''}</p>
                          ) : (
                            <p className="mt-1.5 font-mono text-[11px] text-gray-700 dark:text-gray-300">[binary ciphertext — contents unreadable]</p>
                          )}
                        </div>
                      ))
                    )}
                    <p className="px-1 text-[11px] text-gray-400">This demo relay runs inside your browser so you can inspect it. Real servers would see exactly this: no text, no keys.</p>
                  </div>
                )}
              </section>

              <p className="rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                <strong>Demo note:</strong> {isGroup ? 'The members are' : `${conversation.name} is`} simulated, so {isGroup ? 'their key pairs are' : 'their key pair is'} generated and kept on this device. With a real backend, keys would come from their own phones. Calls in this demo are not encrypted.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
