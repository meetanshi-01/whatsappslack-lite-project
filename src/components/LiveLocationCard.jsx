import React, { useMemo } from 'react';
import useNow from '../hooks/useNow.js';
import { mapsUrl, osmEmbedUrl } from '../utils/messageUtils.js';

const clock = (ms) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function timeLeft(ms) {
  const mins = Math.max(0, Math.ceil(ms / 60000));
  if (mins >= 60) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h} h${m ? ` ${m} min` : ''} left`;
  }
  return `${mins} min left`;
}

function ago(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  return `${Math.round(s / 60)} min ago`;
}

/**
 * A live-location bubble. While active it shows a live map, the time left, and a
 * "Stop sharing" button; afterwards it shows the last known spot as "ended".
 * `share` is the live state from useLiveLocation (undefined ⇒ the share is over).
 */
export default function LiveLocationCard({ message, share, onStop, isMine }) {
  const base = message.liveLocation;
  const active = share?.status === 'active';
  const now = useNow(active, 5000);
  const coords = share?.coords || base;
  const expiresAt = share?.expiresAt || base.expiresAt;

  // Map only re-centres when you've moved ~10 m (4 decimals), so it doesn't flicker
  const mapKey = `${coords.latitude.toFixed(4)},${coords.longitude.toFixed(4)}`;
  const mapSrc = useMemo(() => {
    const [latitude, longitude] = mapKey.split(',').map(Number);
    return osmEmbedUrl({ latitude, longitude });
  }, [mapKey]);

  const endedText = share?.status === 'expired' ? "Live location ended · time's up" : 'Live location ended';

  return (
    <div className="w-64 max-w-full overflow-hidden rounded-md">
      <div className="relative">
        <iframe title={active ? 'Live location map' : 'Last shared location'} src={mapSrc} loading="lazy" className={`pointer-events-none h-36 w-full border-0 ${active ? '' : 'grayscale'}`} />
        {active && (
          <span className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white">
            <span className="h-2 w-2 animate-pulse rounded-full bg-brand-400" aria-hidden="true" />
            LIVE
          </span>
        )}
      </div>

      <div className="space-y-1.5 px-2.5 py-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold">
          <span aria-hidden="true">📡</span>
          {active ? 'Live location' : endedText}
        </p>
        {active ? (
          <>
            <p className="text-xs text-gray-600 dark:text-wa-mutedDark" aria-live="polite">
              Until {clock(expiresAt)} · {timeLeft(expiresAt - now)}
            </p>
            <p className="text-[11px] text-gray-500 dark:text-wa-mutedDark">Updated {ago(now - share.updatedAt)}</p>
            {isMine && (
              <button
                type="button"
                onClick={() => onStop(message.id)}
                className="mt-1 w-full rounded-lg bg-red-500 py-1.5 text-sm font-semibold text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-wa-outDark"
              >
                Stop sharing
              </button>
            )}
          </>
        ) : (
          <a href={mapsUrl(coords)} target="_blank" rel="noopener noreferrer" className="block text-xs text-gray-600 underline-offset-2 hover:underline dark:text-wa-mutedDark">
            Last location · Open in Maps ↗
          </a>
        )}
      </div>
    </div>
  );
}
