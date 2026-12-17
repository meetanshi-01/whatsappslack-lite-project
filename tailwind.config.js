/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-18px) rotate(6deg)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'pop-in': {
          '0%': { opacity: '0', transform: 'scale(0.85) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'msg-in': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        blob: {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '33%': { transform: 'translate(30px, -40px) scale(1.1)' },
          '66%': { transform: 'translate(-20px, 20px) scale(0.95)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        confetti: {
          '0%': { transform: 'translateY(-20px) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(420px) rotate(720deg)', opacity: '0' },
        },
        'wave': {
          '0%, 60%, 100%': { transform: 'rotate(0deg)' },
          '10%, 30%': { transform: 'rotate(14deg)' },
          '20%, 40%': { transform: 'rotate(-8deg)' },
          '50%': { transform: 'rotate(10deg)' },
        },
        shrink: {
          '0%': { width: '100%' },
          '100%': { width: '0%' },
        },
        pulsering: {
          '0%': { boxShadow: '0 0 0 0 rgba(37, 211, 102, 0.6)' },
          '100%': { boxShadow: '0 0 0 14px rgba(37, 211, 102, 0)' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        'fade-up': 'fade-up 0.7s ease-out both',
        'pop-in': 'pop-in 0.35s ease-out both',
        'msg-in': 'msg-in 0.35s ease-out both',
        blob: 'blob 14s ease-in-out infinite',
        shimmer: 'shimmer 6s linear infinite',
        confetti: 'confetti 3.2s ease-in forwards',
        wave: 'wave 2.2s ease-in-out infinite',
        shrink: 'shrink 6s linear forwards',
        pulsering: 'pulsering 1.6s ease-out infinite',
      },
      colors: {
        // WhatsApp-style greens: 500 is the classic accent, 600 the header teal
        brand: {
          50: '#e8f8f1',
          100: '#cdf2e1',
          200: '#a5e6cb',
          300: '#6fd6ab',
          400: '#25d366',
          500: '#00a884',
          600: '#008069',
          700: '#006b57',
          800: '#005446',
        },
        wa: {
          wall: '#efeae2', // chat wallpaper (light)
          wallDark: '#0b141a', // chat wallpaper (dark)
          panel: '#f0f2f5', // top bars / input bar (light)
          panelDark: '#202c33', // top bars / incoming bubbles (dark)
          side: '#111b21', // sidebar (dark)
          out: '#d9fdd3', // outgoing bubble (light)
          outDark: '#005c4b', // outgoing bubble (dark)
          tick: '#53bdeb', // "read" blue ticks
          text: '#e9edef', // primary text (dark)
          muted: '#667781', // secondary text (light)
          mutedDark: '#8696a0', // secondary text (dark)
        },
        slackpurple: {
          500: '#4a154b',
          600: '#3a0e3d',
        },
      },
    },
  },
  plugins: [],
};
