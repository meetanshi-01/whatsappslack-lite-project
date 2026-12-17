import '@testing-library/jest-dom/vitest';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeEach } from 'vitest';
import { cleanup } from '@testing-library/react';

Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
Object.defineProperty(window, 'crypto', { value: webcrypto, configurable: true });
window.matchMedia = window.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
window.HTMLElement.prototype.scrollIntoView = () => {};
URL.createObjectURL = URL.createObjectURL || (() => 'blob:mock');
URL.revokeObjectURL = URL.revokeObjectURL || (() => {});
// fetch for built-in GIFs: return a small buffer
globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => new Uint8Array(64).buffer, json: async () => ({ data: [] }) });
afterEach(() => { cleanup(); localStorage.clear(); sessionStorage.clear(); });

// Controllable fake geolocation
const geo = { watchers: new Map(), nextId: 1, cleared: [], pos: { latitude: 30.9010, longitude: 76.4310, accuracy: 12 }, denied: false };
globalThis.__geo = geo;
const toPos = (p) => ({ coords: { latitude: p.latitude, longitude: p.longitude, accuracy: p.accuracy } });
Object.defineProperty(navigator, 'geolocation', {
  configurable: true,
  value: {
    getCurrentPosition: (ok, fail) => (geo.denied ? fail({ code: 1 }) : ok(toPos(geo.pos))),
    watchPosition: (ok) => { const id = geo.nextId++; geo.watchers.set(id, ok); return id; },
    clearWatch: (id) => { geo.watchers.delete(id); geo.cleared.push(id); },
  },
});
geo.emit = (p) => { geo.pos = { ...geo.pos, ...p }; geo.watchers.forEach((cb) => cb(toPos(geo.pos))); };
beforeEach(() => { geo.watchers.clear(); geo.cleared.length = 0; geo.denied = false; geo.pos = { latitude: 30.9010, longitude: 76.4310, accuracy: 12 }; });
