import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';

const CONFETTI_COLORS = ['#25d366', '#16a34a', '#facc15', '#f472b6', '#60a5fa', '#a78bfa', '#fb923c'];
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: `${(i % 9) * 0.18}s`,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: 6 + (i % 4) * 2,
  round: i % 3 === 0,
}));

/**
 * Pop-up shown once right after a successful login / sign-up.
 * Reads the display name from AuthContext and dismisses itself after 6s.
 */
export default function WelcomeModal() {
  const { welcome, dismissWelcome } = useAuth();

  useEffect(() => {
    if (!welcome) return undefined;
    const timer = setTimeout(dismissWelcome, 6000);
    const onKey = (e) => e.key === 'Escape' && dismissWelcome();
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [welcome, dismissWelcome]);

  if (!welcome) return null;

  const firstName = welcome.name.split(' ')[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
      onClick={dismissWelcome}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm animate-pop-in overflow-hidden rounded-3xl bg-white p-8 text-center shadow-2xl dark:bg-gray-900"
      >
        {/* Confetti */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden" aria-hidden="true">
          {CONFETTI.map((c, i) => (
            <span
              key={i}
              className="absolute top-0 animate-confetti"
              style={{
                left: c.left,
                width: c.size,
                height: c.size,
                backgroundColor: c.color,
                borderRadius: c.round ? '9999px' : '2px',
                animationDelay: c.delay,
              }}
            />
          ))}
        </div>

        <div className="relative">
          <span className="inline-block origin-[70%_70%] animate-wave text-6xl" aria-hidden="true">
            {welcome.birthday ? '🎂' : welcome.switched ? '🔁' : '👋'}
          </span>
          <h2 id="welcome-title" className="mt-4 text-2xl font-extrabold text-gray-900 dark:text-gray-50">
            {welcome.switched ? 'Switched to ' : `${welcome.isNew ? 'Welcome' : 'Welcome back'}, `}
            <span className="bg-gradient-to-r from-brand-500 to-emerald-400 bg-clip-text text-transparent">
              {firstName}
            </span>
            {welcome.switched ? '' : '!'}
          </h2>
          {welcome.birthday && (
            <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">
              🎂 Happy Birthday{welcome.age > 0 ? ` — you're turning ${welcome.age}` : ''}! 🎉
            </p>
          )}
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            {welcome.switched
              ? `You're now using ${welcome.name}'s account. Your chats, contacts and settings are exactly as you left them.`
              : welcome.isNew
              ? "Your account is ready. Say hi to your team, share a photo, drop a pin — it's all here."
              : "Good to see you again. Your conversations are right where you left them."}
          </p>

          <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-300">
            🔒 Your chats are end-to-end encrypted
          </p>

          <button
            type="button"
            onClick={dismissWelcome}
            autoFocus
            className="mt-6 w-full rounded-xl bg-brand-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/30 transition hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
          >
            Start chatting 🚀
          </button>

          <div className="mt-4 h-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800" aria-hidden="true">
            <div className="h-full animate-shrink rounded-full bg-brand-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
