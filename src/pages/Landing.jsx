import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

const FEATURES = [
  { icon: '👥', title: 'Group chats', description: 'Create groups with friends, family or your team. Everything stays end-to-end encrypted.' },
  { icon: '😄', title: 'Emojis everywhere', description: 'A full emoji picker with categories and recents. Send a 🔥 in one tap.' },
  { icon: '🖼️', title: 'Photos, videos & files', description: 'Share photos, videos, audio and documents. Preview them before you send.' },
  { icon: '📍', title: 'Share your location', description: 'Drop a live map pin so friends can find you — only when you choose to.' },
  { icon: '🔒', title: 'End-to-end encrypted', description: 'Messages, photos, files and locations are locked on your device. Only you and your contact can read them.' },
  { icon: '🌓', title: 'Light & dark mode', description: 'Day or night, it always looks great and is easy on the eyes.' },
];

const STEPS = [
  { n: '1', title: 'Create your account', text: 'Sign up with your email or phone in under a minute.' },
  { n: '2', title: 'Pick a conversation', text: 'Jump into a chat or a team channel from your sidebar.' },
  { n: '3', title: 'Share anything', text: 'Text, emojis, media and your location — all in one place.' },
];

const FLOATERS = [
  { emoji: '💬', className: 'left-[6%] top-[22%] text-4xl animate-float' },
  { emoji: '😍', className: 'right-[8%] top-[16%] text-5xl animate-float-slow' },
  { emoji: '📸', className: 'left-[12%] bottom-[18%] text-4xl animate-float-slow' },
  { emoji: '📍', className: 'right-[14%] bottom-[24%] text-4xl animate-float' },
  { emoji: '🎉', className: 'left-[46%] top-[8%] text-3xl animate-float-slow' },
];

const DEMO_SCRIPT = [
  { from: 'them', kind: 'text', text: 'Hey! Just landed in Goa 🌴' },
  { from: 'me', kind: 'text', text: 'Send a pic! 📸' },
  { from: 'them', kind: 'photo' },
  { from: 'me', kind: 'text', text: 'Wow 😍 Where exactly are you?' },
  { from: 'them', kind: 'location' },
  { from: 'me', kind: 'text', text: 'On my way 🚀' },
];

/* ------------------------------------------------------------------ */
/* Live chat demo (phone mock-up)                                      */
/* ------------------------------------------------------------------ */

function DemoBubble({ item }) {
  const mine = item.from === 'me';
  const base = `max-w-[78%] animate-msg-in rounded-2xl p-1.5 text-[13px] shadow ${
    mine ? 'ml-auto rounded-br-sm bg-brand-500 text-white' : 'rounded-bl-sm bg-white text-gray-800'
  }`;

  if (item.kind === 'photo') {
    return (
      <div className={base}>
        <div className="relative grid h-28 w-44 place-items-center overflow-hidden rounded-xl bg-gradient-to-b from-sky-300 via-orange-200 to-amber-300">
          <span className="absolute right-4 top-3 text-2xl">☀️</span>
          <span className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-sky-600 to-sky-400/60" />
          <span className="relative mt-4 text-4xl">🏖️</span>
        </div>
        <p className="px-1.5 pb-0.5 pt-1">Paradise! 🌅</p>
      </div>
    );
  }
  if (item.kind === 'location') {
    return (
      <div className={base}>
        <div
          className="relative h-24 w-44 overflow-hidden rounded-xl bg-emerald-100"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.7) 2px, transparent 2px), linear-gradient(90deg, rgba(255,255,255,.7) 2px, transparent 2px)',
            backgroundSize: '26px 26px',
          }}
        >
          <span className="absolute left-0 top-9 h-3 w-full -rotate-6 bg-sky-200" />
          <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[70%] text-3xl drop-shadow">📍</span>
          <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 translate-y-2 animate-pulsering rounded-full bg-brand-400" />
        </div>
        <p className="px-1.5 pb-0.5 pt-1 text-[11px] font-semibold">📍 Shared location</p>
      </div>
    );
  }
  return <div className={`${base} px-3 py-1.5`}>{item.text}</div>;
}

function PhoneDemo() {
  const [count, setCount] = useState(0);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    let timer;
    if (count >= DEMO_SCRIPT.length) {
      timer = setTimeout(() => setCount(0), 4000);
    } else if (DEMO_SCRIPT[count].from === 'them') {
      setTyping(true);
      timer = setTimeout(() => { setTyping(false); setCount((c) => c + 1); }, 1400);
    } else {
      timer = setTimeout(() => setCount((c) => c + 1), 1100);
    }
    return () => clearTimeout(timer);
  }, [count]);

  return (
    <div className="relative mx-auto w-[17rem] animate-float-slow sm:w-[19rem]" aria-hidden="true">
      <div className="absolute -inset-6 rounded-[3rem] bg-white/20 blur-2xl" />
      <div className="relative rounded-[2.5rem] border-[10px] border-gray-900 bg-gray-900 shadow-2xl">
        <div className="absolute left-1/2 top-0 z-10 h-5 w-24 -translate-x-1/2 rounded-b-2xl bg-gray-900" />
        <div className="flex h-[30rem] flex-col overflow-hidden rounded-[1.8rem] bg-[#ece5dd] sm:h-[33rem]">
          <div className="flex items-center gap-2.5 bg-brand-600 px-4 pb-3 pt-7 text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/25 text-xs font-bold">AM</span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">Arjun Mehta</p>
              <p className="text-[10px] text-white/80">{typing ? 'typing…' : '🔒 end-to-end encrypted'}</p>
            </div>
          </div>
          <div className="flex flex-1 flex-col justify-end gap-2 overflow-hidden px-3 pb-3">
            {DEMO_SCRIPT.slice(0, count).map((item, i) => (
              <DemoBubble key={`${i}-${count === 0}`} item={item} />
            ))}
            {typing && (
              <div className="flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-sm bg-white py-3 shadow">
                {[0, 150, 300].map((d) => (
                  <span key={d} className="typing-dot h-1.5 w-1.5 rounded-full bg-gray-400" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 bg-white/90 px-3 py-2.5">
            <span className="text-lg">😊</span>
            <span className="text-lg">📎</span>
            <span className="flex-1 rounded-full bg-gray-100 px-3 py-1.5 text-xs text-gray-400">Type a message…</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/chat" replace />;
  }

  const goSignup = () => navigate('/signup');
  const goLogin = () => navigate('/login');

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-slackpurple-500 text-white dark:from-gray-950 dark:via-gray-950 dark:to-slackpurple-600/60">
      {/* Animated background blobs */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-24 top-10 h-80 w-80 animate-blob rounded-full bg-emerald-300/25 blur-3xl" />
        <div className="absolute -right-20 top-1/3 h-96 w-96 animate-blob rounded-full bg-fuchsia-400/20 blur-3xl [animation-delay:-5s]" />
        <div className="absolute bottom-0 left-1/3 h-72 w-72 animate-blob rounded-full bg-sky-300/20 blur-3xl [animation-delay:-9s]" />
      </div>

      {/* Header */}
      <header
        className={`sticky top-0 z-30 flex items-center justify-between px-5 py-3.5 transition-all sm:px-8 ${
          scrolled ? 'bg-black/25 shadow-lg backdrop-blur-md' : ''
        }`}
      >
        <a href="#top" className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/15 text-lg backdrop-blur-sm" aria-hidden="true">💬</span>
          <span className="text-sm font-bold tracking-wide sm:text-base">WhatsAppSlack Lite</span>
        </a>
        <nav className="hidden items-center gap-6 text-sm font-medium text-white/80 md:flex" aria-label="Page sections">
          <a href="#features" className="hover:text-white">Features</a>
          <a href="#how" className="hover:text-white">How it works</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <button type="button" onClick={goLogin} className="rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50">
            Log in
          </button>
          <button type="button" onClick={goSignup} className="rounded-lg bg-white px-3.5 py-2 text-sm font-semibold text-brand-700 shadow-sm transition hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-white/60 sm:px-4">
            Sign up
          </button>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-10 lg:grid-cols-2 lg:pt-16">
        {FLOATERS.map((f) => (
          <span key={f.emoji} aria-hidden="true" className={`pointer-events-none absolute hidden select-none opacity-70 lg:block ${f.className}`}>
            {f.emoji}
          </span>
        ))}

        <div className="animate-fade-up text-center lg:text-left">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold backdrop-blur-sm">
            <span className="h-2 w-2 animate-pulsering rounded-full bg-brand-400" aria-hidden="true" />
            Free to use · Light &amp; dark mode
          </span>

          <h1 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Chat like WhatsApp.
            <br />
            <span className="animate-shimmer bg-gradient-to-r from-white via-emerald-200 to-white bg-[length:200%_auto] bg-clip-text text-transparent">
              Work like Slack.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg lg:mx-0">
            One cozy place for your conversations. Send messages, emojis, photos, videos and
            even your live location — with the focus and organization of a team workspace.
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
            <button type="button" onClick={goSignup} className="group rounded-xl bg-white px-7 py-3.5 text-sm font-bold text-brand-700 shadow-xl shadow-black/20 transition hover:scale-[1.03] hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-white/60 sm:text-base">
              Get started — it's free{' '}
              <span className="inline-block transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </button>
            <button type="button" onClick={goLogin} className="rounded-xl border border-white/40 px-7 py-3.5 text-sm font-semibold transition-colors hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50 sm:text-base">
              I already have an account
            </button>
          </div>

          <ul className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-medium text-white/75 lg:justify-start">
            <li>✓ End-to-end encrypted</li>
            <li>✓ Group chats</li>
            <li>✓ No ads</li>
            <li>✓ Emoji &amp; media sharing</li>
            <li>✓ Location sharing</li>
          </ul>
        </div>

        <div className="animate-fade-up [animation-delay:200ms]">
          <PhoneDemo />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 mx-auto max-w-6xl scroll-mt-20 px-6 py-16">
        <div className="text-center">
          <h2 className="text-3xl font-extrabold sm:text-4xl">Everything you need to talk</h2>
          <p className="mx-auto mt-3 max-w-xl text-white/75">Simple, fast and expressive — without the clutter.</p>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="group rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm transition duration-300 hover:-translate-y-1.5 hover:border-white/30 hover:bg-white/15 hover:shadow-xl hover:shadow-black/10">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/15 text-2xl transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6" aria-hidden="true">
                {f.icon}
              </span>
              <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/75">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative z-10 mx-auto max-w-5xl scroll-mt-20 px-6 py-16">
        <h2 className="text-center text-3xl font-extrabold sm:text-4xl">Up and running in 3 steps</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="relative rounded-2xl bg-white/10 p-6 text-center backdrop-blur-sm">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-white text-lg font-extrabold text-brand-700 shadow-lg">{s.n}</span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-white/75">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Final CTA */}
      <section className="relative z-10 mx-auto max-w-4xl px-6 pb-16 pt-6">
        <div className="rounded-3xl border border-white/20 bg-white/10 px-6 py-12 text-center backdrop-blur-md sm:px-12">
          <p className="text-4xl" aria-hidden="true">🚀</p>
          <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">Ready to start chatting?</h2>
          <p className="mx-auto mt-3 max-w-md text-white/80">Create your free account and say hello to your people.</p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={goSignup} className="rounded-xl bg-white px-7 py-3 text-sm font-bold text-brand-700 shadow-lg transition hover:scale-[1.03] hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-white/60">
              Create free account
            </button>
            <button type="button" onClick={goLogin} className="rounded-xl border border-white/40 px-7 py-3 text-sm font-semibold hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50">
              Log in
            </button>
          </div>
        </div>
      </section>

      <footer className="relative z-10 flex flex-col items-center gap-2 border-t border-white/10 px-6 py-8 text-xs text-white/60">
        <button type="button" onClick={toggleTheme} className="hover:text-white/90">
          Switch to {theme === 'dark' ? 'light' : 'dark'} mode
        </button>
        <p>© {new Date().getFullYear()} WhatsAppSlack Lite</p>
      </footer>
    </div>
  );
}
