/**
 * Simulated message relay ("the server").
 *
 * In a real deployment this is a remote server. Here it lives in the browser
 * so the app can show exactly what a server would be able to see: only
 * ciphertext, IVs, sizes and timestamps — never keys or plaintext.
 */
let entries = [];
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => fn());
}

export const relay = {
  postMessage(envelope) {
    entries = [
      ...entries.slice(-99),
      {
        kind: 'message',
        id: envelope.id,
        conv: envelope.conv,
        from: envelope.from,
        peer: envelope.peer,
        iv: envelope.iv,
        ct: envelope.ct,
        bytes: Math.ceil((envelope.ct.length * 3) / 4),
        ts: envelope.ts,
      },
    ];
    emit();
  },
  postAttachment({ conv, id, from, bytes, ts }) {
    entries = [...entries.slice(-99), { kind: 'attachment', id, conv, from, peer: null, bytes, ts }];
    emit();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  getSnapshot() {
    return entries;
  },
};
