import React, { useEffect, useRef, useState } from 'react';
import { LIVE_DURATIONS } from '../hooks/useLiveLocation.js';
import { osmEmbedUrl } from '../utils/messageUtils.js';

const GEO_ERRORS = {
  1: 'Location permission was denied. Allow it in your browser settings and try again.',
  2: "Couldn't determine your location. Check your connection or GPS and try again.",
  3: 'Getting your location took too long. Please try again.',
};

function getPosition() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject({ message: "Your browser doesn't support location sharing." });
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Math.round(pos.coords.accuracy),
        }),
      (err) => reject({ message: GEO_ERRORS[err.code] || 'Unable to get your location.' }),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
    );
  });
}

function Option({ icon, title, text, onClick, accent }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-4 rounded-2xl border border-gray-200 p-4 text-left transition-colors hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-white/10 dark:hover:bg-white/5"
    >
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-2xl ${accent}`} aria-hidden="true">{icon}</span>
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-gray-900 dark:text-wa-text">{title}</span>
        <span className="mt-0.5 block text-sm text-gray-500 dark:text-wa-mutedDark">{text}</span>
      </span>
    </button>
  );
}

/**
 * "Share location" sheet: send your current location once, or share a live location
 * for 30 minutes or 12 hours (stoppable any time from the chat).
 */
export default function LocationShareSheet({ onClose, onSendCurrent, onStartLive }) {
  const [step, setStep] = useState('choose'); // choose | current | live
  const [coords, setCoords] = useState(null);
  const [duration, setDuration] = useState(LIVE_DURATIONS[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const closeRef = useRef(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      cancelledRef.current = true;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const chooseCurrent = async () => {
    setStep('current');
    setError('');
    setCoords(null);
    setLoading(true);
    try {
      const c = await getPosition();
      if (!cancelledRef.current) setCoords(c);
    } catch (e) {
      if (!cancelledRef.current) setError(e.message);
    }
    if (!cancelledRef.current) setLoading(false);
  };

  const startLive = async () => {
    setError('');
    setLoading(true);
    try {
      const c = await getPosition();
      if (cancelledRef.current) return;
      onStartLive({ coords: c, durationMs: LIVE_DURATIONS.find((d) => d.id === duration).ms });
      onClose();
    } catch (e) {
      if (!cancelledRef.current) {
        setError(e.message);
        setLoading(false);
      }
    }
  };

  const back = () => {
    setStep('choose');
    setError('');
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[72] flex items-end justify-center bg-black/50 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="loc-sheet-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-md animate-pop-in overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-wa-side sm:rounded-3xl"
      >
        <header className="flex items-center justify-between px-5 pb-2 pt-5">
          <div className="flex items-center gap-2">
            {step !== 'choose' && (
              <button type="button" onClick={back} aria-label="Back" className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-white/10">←</button>
            )}
            <h2 id="loc-sheet-title" className="text-lg font-bold text-gray-900 dark:text-wa-text">
              {step === 'live' ? 'Share live location' : step === 'current' ? 'Send your location' : 'Share location'}
            </h2>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-white/10">✕</button>
        </header>

        <div className="space-y-3 px-5 pb-5 pt-2">
          {step === 'choose' && (
            <>
              <Option icon="📍" title="Send your current location" text="Share where you are right now, once." accent="bg-red-100 dark:bg-red-500/20" onClick={chooseCurrent} />
              <Option icon="📡" title="Share live location" text="Your position keeps updating while you move. You choose how long." accent="bg-brand-100 dark:bg-brand-500/20" onClick={() => { setStep('live'); setError(''); }} />
              <p className="px-1 text-xs text-gray-400">🔒 Locations are end-to-end encrypted like your messages.</p>
            </>
          )}

          {step === 'current' && (
            <>
              {loading && (
                <div className="flex items-center gap-3 rounded-2xl bg-gray-50 p-4 text-sm text-gray-600 dark:bg-white/5 dark:text-wa-mutedDark" role="status">
                  <span className="h-5 w-5 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" aria-hidden="true" />
                  Getting your location… (allow access if your browser asks)
                </div>
              )}
              {coords && (
                <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-white/10">
                  <iframe title="Your current location" src={osmEmbedUrl(coords)} loading="lazy" className="h-44 w-full border-0" />
                  <p className="px-4 py-3 text-sm text-gray-600 dark:text-wa-mutedDark">
                    📍 {coords.latitude}, {coords.longitude} · accurate to ~{coords.accuracy} m
                  </p>
                </div>
              )}
              {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
              <button
                type="button"
                disabled={!coords}
                onClick={() => { onSendCurrent(coords); onClose(); }}
                className="w-full rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-50 dark:focus:ring-offset-wa-side"
              >
                Send current location
              </button>
            </>
          )}

          {step === 'live' && (
            <>
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-gray-700 dark:text-wa-text">Share for</legend>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="How long to share">
                  {LIVE_DURATIONS.map((d) => (
                    <label
                      key={d.id}
                      className={`flex cursor-pointer items-center justify-center rounded-xl border-2 px-3 py-3 text-sm font-semibold transition-colors focus-within:ring-2 focus-within:ring-brand-500 ${
                        duration === d.id
                          ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/20 dark:text-brand-200'
                          : 'border-gray-200 text-gray-700 hover:bg-gray-50 dark:border-white/10 dark:text-wa-text dark:hover:bg-white/5'
                      }`}
                    >
                      <input type="radio" name="live-duration" value={d.id} checked={duration === d.id} onChange={() => setDuration(d.id)} className="sr-only" />
                      {d.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <ul className="space-y-1 rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-white/5 dark:text-wa-mutedDark">
                <li>• Sharing stops by itself when the time is up.</li>
                <li>• You can <strong>stop sharing at any moment</strong> from the chat or the banner at the top.</li>
                <li>• Keep this tab open — sharing ends if you close it.</li>
              </ul>
              {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
              <button
                type="button"
                onClick={startLive}
                disabled={loading}
                className="w-full rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:opacity-60 dark:focus:ring-offset-wa-side"
              >
                {loading ? 'Getting your location…' : 'Start sharing'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
