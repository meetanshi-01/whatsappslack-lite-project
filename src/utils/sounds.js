/**
 * Tiny Web Audio synth — no audio files needed. Ringtones loop until stopped,
 * message tones play once. Everything is wrapped in try/catch because audio can
 * be blocked by the browser until the user has interacted with the page.
 */

let audioCtx = null;

function getCtx() {
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

/** Call from a click handler so later sounds are allowed to play. */
export function unlockAudio() {
  getCtx();
}

// notes: [frequencyHz, startOffsetSec, durationSec]
const RINGTONES = {
  classic: { label: 'Classic ring', period: 3, type: 'sine', notes: [[440, 0, 0.45], [480, 0, 0.45], [440, 0.6, 0.45], [480, 0.6, 0.45]] },
  chime: { label: 'Soft chime', period: 2.6, type: 'sine', notes: [[784, 0, 0.35], [988, 0.28, 0.35], [1175, 0.56, 0.75]] },
  digital: { label: 'Digital beeps', period: 2, type: 'square', gain: 0.35, notes: [[880, 0, 0.12], [880, 0.22, 0.12], [880, 0.44, 0.12], [1175, 0.7, 0.28]] },
  melody: { label: 'Happy melody', period: 3.4, type: 'triangle', notes: [[523, 0, 0.2], [659, 0.22, 0.2], [784, 0.44, 0.2], [1047, 0.66, 0.45], [784, 1.2, 0.2], [659, 1.42, 0.2], [784, 1.64, 0.5]] },
};

const MESSAGE_TONES = {
  ding: { label: 'Ding', type: 'sine', notes: [[880, 0, 0.15], [1175, 0.12, 0.3]] },
  pop: { label: 'Pop', type: 'sine', notes: [[600, 0, 0.08], [950, 0.06, 0.14]] },
  bell: { label: 'Bell', type: 'triangle', notes: [[1318, 0, 0.45], [1568, 0.16, 0.55]] },
};

const RINGBACK = { period: 4, type: 'sine', gain: 0.6, notes: [[440, 0, 1], [480, 0, 1]] };

export const RINGTONE_OPTIONS = [
  ...Object.entries(RINGTONES).map(([id, p]) => ({ id, label: p.label })),
  { id: 'silent', label: 'Silent (vibrate only)' },
];

export const MESSAGE_TONE_OPTIONS = [
  ...Object.entries(MESSAGE_TONES).map(([id, p]) => ({ id, label: p.label })),
  { id: 'none', label: 'None' },
];

function scheduleCycle(pattern, volume) {
  const ctx = getCtx();
  if (!ctx) return;
  const peak = (Math.max(0, Math.min(100, volume)) / 100) * 0.3 * (pattern.gain || 1);
  if (peak <= 0) return;
  const t0 = ctx.currentTime + 0.02;

  pattern.notes.forEach(([freq, offset, dur]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = t0 + offset;
    osc.type = pattern.type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.02);
    gain.gain.setValueAtTime(peak, start + Math.max(0.02, dur - 0.06));
    gain.gain.linearRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  });
}

function startLoop(pattern, volume) {
  scheduleCycle(pattern, volume);
  const id = setInterval(() => scheduleCycle(pattern, volume), pattern.period * 1000);
  return () => clearInterval(id);
}

/** Loops a ringtone until the returned stop() is called. */
export function startRingtone(id, volume) {
  const pattern = RINGTONES[id];
  if (!pattern) return () => {};
  return startLoop(pattern, volume);
}

/** The "ringing…" sound the caller hears on an outgoing call. */
export function startRingback(volume) {
  return startLoop(RINGBACK, volume);
}

/** Plays one cycle of a ringtone (for the preview button in Settings). */
export function previewRingtone(id, volume) {
  const pattern = RINGTONES[id];
  if (pattern) scheduleCycle(pattern, volume);
}

export function playMessageTone(id, volume) {
  const pattern = MESSAGE_TONES[id];
  if (pattern) scheduleCycle(pattern, volume);
}
