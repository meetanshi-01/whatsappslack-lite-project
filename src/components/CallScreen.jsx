import React, { useEffect, useRef, useState } from 'react';
import { startRingback, startRingtone } from '../utils/sounds.js';

function formatDuration(total) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function RoundButton({ onClick, label, active, danger, accept, children }) {
  const color = danger
    ? 'bg-red-500 text-white hover:bg-red-600'
    : accept
    ? 'bg-green-500 text-white hover:bg-green-600'
    : active
    ? 'bg-white text-gray-900'
    : 'bg-white/15 text-white hover:bg-white/25';
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        aria-pressed={active === undefined ? undefined : !!active}
        className={`grid h-14 w-14 place-items-center rounded-full text-2xl shadow-lg transition focus:outline-none focus:ring-2 focus:ring-white/70 ${color}`}
      >
        {children}
      </button>
      <span className="text-[11px] text-white/80">{label}</span>
    </div>
  );
}

/**
 * Full-screen simulated call (voice or video, incoming or outgoing).
 * Phases: calling → ringing → connected   |   incoming → connected
 */
export default function CallScreen({ contact, mode, direction, sounds, vibrate, onFinish }) {
  const [phase, setPhase] = useState(direction === 'incoming' ? 'incoming' : 'calling');
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [camOn, setCamOn] = useState(mode === 'video');
  const [camError, setCamError] = useState('');

  const secondsRef = useRef(0);
  const finishedRef = useRef(false);
  const videoRef = useRef(null);
  secondsRef.current = seconds;

  const finish = (status) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinish({ status, duration: secondsRef.current });
  };

  // Outgoing call progression
  useEffect(() => {
    let timer;
    if (phase === 'calling') timer = setTimeout(() => setPhase('ringing'), 1200);
    else if (phase === 'ringing') timer = setTimeout(() => setPhase('connected'), 4500);
    return () => clearTimeout(timer);
  }, [phase]);

  // Incoming call auto-misses after 25s
  useEffect(() => {
    if (phase !== 'incoming') return undefined;
    const timer = setTimeout(() => finish('missed'), 25000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Sounds + vibration
  useEffect(() => {
    let stop = () => {};
    let vibrateTimer;
    if (phase === 'ringing') {
      stop = startRingback(sounds.volume);
    } else if (phase === 'incoming') {
      if (sounds.ringtone !== 'silent') stop = startRingtone(sounds.ringtone, sounds.volume);
      if (vibrate && navigator.vibrate) {
        navigator.vibrate([400, 200, 400]);
        vibrateTimer = setInterval(() => navigator.vibrate([400, 200, 400]), 2000);
      }
    }
    return () => {
      stop();
      clearInterval(vibrateTimer);
      if (navigator.vibrate) navigator.vibrate(0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Call timer
  useEffect(() => {
    if (phase !== 'connected') return undefined;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // Local camera preview for video calls
  const cameraActive = mode === 'video' && camOn && phase !== 'incoming';
  useEffect(() => {
    if (!cameraActive) return undefined;
    let stream;
    let cancelled = false;
    setCamError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamError('Camera is not available in this browser (needs https or localhost).');
      return undefined;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'user' }, audio: false })
      .then((s) => {
        if (cancelled) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
      })
      .catch(() => !cancelled && setCamError('Camera permission was denied or no camera was found.'));
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [cameraActive]);

  const statusText =
    phase === 'calling' ? 'Calling…'
    : phase === 'ringing' ? 'Ringing…'
    : phase === 'incoming' ? `Incoming ${contact.isGroup ? 'group ' : ''}${mode === 'video' ? 'video' : 'voice'} call`
    : formatDuration(seconds);

  const endCall = () =>
    finish(phase === 'connected' ? 'completed' : phase === 'incoming' ? 'declined' : 'cancelled');

  const isVideoConnected = mode === 'video' && phase === 'connected';

  return (
    <div role="dialog" aria-modal="true" aria-label={`Call with ${contact.name}`} className="fixed inset-0 z-[60] flex flex-col items-center justify-between bg-gradient-to-b from-slate-800 via-slate-900 to-black px-6 py-12 text-white">
      {/* Remote side */}
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="relative">
          {(phase === 'calling' || phase === 'ringing' || phase === 'incoming') && (
            <>
              <span className="absolute inset-0 animate-ping rounded-full bg-brand-400/30" aria-hidden="true" />
              <span className="absolute -inset-3 animate-pulse rounded-full bg-brand-400/10" aria-hidden="true" />
            </>
          )}
          <span className={`relative grid place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 font-bold shadow-2xl ${isVideoConnected ? 'h-28 w-28' : 'h-36 w-36'} ${contact.isGroup ? 'text-6xl' : isVideoConnected ? 'text-3xl' : 'text-5xl'}`}>
            {contact.avatar}
          </span>
        </div>
        <h2 className="mt-6 text-2xl font-bold">{contact.name}</h2>
        <p className="mt-1 text-sm tabular-nums text-white/70" aria-live="polite">{statusText}</p>
        {contact.isGroup && (
          <ul className="mt-5 flex max-w-xs flex-wrap justify-center gap-2" aria-label="Participants">
            {(contact.members || []).map((m) => (
              <li key={m.id} className={`flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-3 text-xs transition-opacity ${phase === 'connected' ? 'opacity-100' : 'opacity-50'}`}>
                <span className="grid h-6 w-6 place-items-center rounded-full bg-brand-500 text-[10px] font-bold">{m.avatar}</span>
                {m.name.split(' ')[0]}
              </li>
            ))}
          </ul>
        )}
        {mode === 'video' && phase === 'connected' && (
          <p className="mt-2 text-xs text-white/50">Simulated video call — {contact.name.split(' ')[0]}'s camera is off</p>
        )}
        {phase === 'connected' && muted && <p className="mt-2 text-xs text-yellow-300">You are muted</p>}
      </div>

      {/* Local camera preview */}
      {mode === 'video' && phase !== 'incoming' && (
        <div className="absolute right-4 top-4 h-40 w-28 overflow-hidden rounded-2xl border border-white/20 bg-black/60 shadow-xl sm:h-48 sm:w-36">
          {camOn && !camError ? (
            <video ref={videoRef} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center p-2 text-center text-[11px] text-white/70">
              {camError || 'Camera off'}
            </div>
          )}
        </div>
      )}

      {/* Controls */}
      {phase === 'incoming' ? (
        <div className="flex items-end gap-16">
          <RoundButton danger label="Decline" onClick={endCall}>📵</RoundButton>
          <RoundButton accept label="Accept" onClick={() => setPhase('connected')}>📞</RoundButton>
        </div>
      ) : (
        <div className="flex flex-wrap items-end justify-center gap-5">
          <RoundButton label={muted ? 'Unmute' : 'Mute'} active={muted} onClick={() => setMuted((v) => !v)}>
            {muted ? '🔇' : '🎤'}
          </RoundButton>
          <RoundButton label="Speaker" active={speaker} onClick={() => setSpeaker((v) => !v)}>🔊</RoundButton>
          {mode === 'video' && (
            <RoundButton label={camOn ? 'Camera off' : 'Camera on'} active={!camOn} onClick={() => setCamOn((v) => !v)}>
              {camOn ? '📷' : '🚫'}
            </RoundButton>
          )}
          <RoundButton danger label="End" onClick={endCall}><span className="inline-block rotate-[135deg]">📞</span></RoundButton>
        </div>
      )}
    </div>
  );
}
