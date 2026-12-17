import React, { useEffect, useState } from 'react';
import {
  COUNTRY_OPTIONS,
  DEFAULT_ISO,
  getCountry,
  isValidEmail,
  normalizeNational,
  phoneHint,
  toE164,
  validatePhone,
} from '../utils/phone.js';

const LAST_COUNTRY_KEY = 'wsl_last_country';

function lastCountry() {
  try {
    const iso = localStorage.getItem(LAST_COUNTRY_KEY);
    return iso && COUNTRY_OPTIONS.some((c) => c.iso === iso) ? iso : DEFAULT_ISO;
  } catch {
    return DEFAULT_ISO;
  }
}

/** Initial value for <ContactField>. Phone mode with the last-used country (India by default). */
export function emptyContactField() {
  return { mode: 'phone', iso: lastCountry(), national: '', email: '' };
}

/** Returns { ok, value, error }. `value` is E.164 ("+919876543210") or a lowercase email. */
export function validateContactField(field) {
  if (field.mode === 'email') {
    const value = field.email.trim();
    if (!value) return { ok: false, error: 'Enter your email address.' };
    if (!isValidEmail(value)) return { ok: false, error: 'Enter a valid email address, like you@example.com.' };
    return { ok: true, value: value.toLowerCase() };
  }
  const country = getCountry(field.iso);
  const check = validatePhone(country, field.national);
  return check.ok ? { ok: true, value: toE164(country, field.national) } : { ok: false, error: check.error };
}

const boxClass =
  'rounded-lg border bg-white text-sm text-gray-900 dark:bg-gray-800 dark:text-gray-100';

/**
 * Phone-or-email input with a country-code picker.
 * Phone mode only accepts digits, caps the length for the chosen country,
 * refuses first digits that country never uses, and understands pasted "+91…" numbers.
 */
export default function ContactField({ field, onChange, idPrefix = 'contact', label, inputRef, error, describedBy }) {
  const [notice, setNotice] = useState('');
  const country = getCountry(field.iso);
  const digits = field.national;
  const phoneCheck = validatePhone(country, digits);

  useEffect(() => {
    if (!notice) return undefined;
    const t = setTimeout(() => setNotice(''), 3500);
    return () => clearTimeout(t);
  }, [notice]);

  const pickCountry = (iso) => {
    const next = getCountry(iso);
    const cleaned = normalizeNational(next, digits);
    setNotice(cleaned.notice);
    try {
      localStorage.setItem(LAST_COUNTRY_KEY, iso);
    } catch {
      /* ignore */
    }
    onChange({ ...field, iso, national: cleaned.digits });
  };

  const handlePhone = (e) => {
    const cleaned = normalizeNational(country, e.target.value);
    setNotice(cleaned.notice);
    if (cleaned.iso !== field.iso) {
      try { localStorage.setItem(LAST_COUNTRY_KEY, cleaned.iso); } catch { /* ignore */ }
    }
    onChange({ ...field, iso: cleaned.iso, national: cleaned.digits });
  };

  const setMode = (mode) => {
    setNotice('');
    onChange({ ...field, mode });
  };

  const invalidLooking = digits.length >= country.min && !phoneCheck.ok;
  const borderClass = error ? 'border-red-400' : 'border-gray-300 dark:border-gray-600';
  const hintId = `${idPrefix}-hint`;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={`${idPrefix}-${field.mode}`} className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {label || (field.mode === 'phone' ? 'Phone number' : 'Email address')}
        </label>
        <div role="tablist" aria-label="Sign in with" className="flex rounded-lg bg-gray-100 p-0.5 text-xs font-semibold dark:bg-gray-800">
          {[
            ['phone', '📱 Phone'],
            ['email', '✉️ Email'],
          ].map(([mode, text]) => (
            <button
              key={mode}
              type="button"
              role="tab"
              aria-selected={field.mode === mode}
              onClick={() => setMode(mode)}
              className={`rounded-md px-2.5 py-1 transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                field.mode === mode
                  ? 'bg-white text-brand-700 shadow-sm dark:bg-gray-700 dark:text-brand-400'
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
              }`}
            >
              {text}
            </button>
          ))}
        </div>
      </div>

      {field.mode === 'phone' ? (
        <>
          <div className="flex gap-2">
            {/* Native <select> laid invisibly over a compact "flag +code" display: keyboard + mobile friendly */}
            <div className="relative w-[7.25rem] shrink-0">
              <select
                aria-label="Country code"
                value={field.iso}
                onChange={(e) => pickCountry(e.target.value)}
                className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.iso} value={c.iso}>
                    {c.flag} {c.name} (+{c.dial})
                  </option>
                ))}
              </select>
              <div className={`flex h-full items-center justify-between px-3 py-2.5 peer-focus:border-brand-500 peer-focus:ring-1 peer-focus:ring-brand-500 ${boxClass} ${borderClass}`} aria-hidden="true">
                <span className="whitespace-nowrap">
                  {country.flag} +{country.dial}
                </span>
                <span className="text-[10px] text-gray-400">▼</span>
              </div>
            </div>

            <input
              id={`${idPrefix}-phone`}
              ref={inputRef}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              value={digits}
              onChange={handlePhone}
              placeholder={'9'.repeat(country.min)}
              aria-invalid={!!error || invalidLooking}
              aria-describedby={[hintId, describedBy].filter(Boolean).join(' ')}
              className={`min-w-0 flex-1 px-3.5 py-2.5 tracking-wide placeholder:text-gray-300 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:placeholder:text-gray-600 ${boxClass} ${borderClass}`}
            />
          </div>

          <div id={hintId} className="mt-1 flex items-start justify-between gap-3 text-xs" aria-live="polite">
            {notice ? (
              <span className="text-amber-600 dark:text-amber-400">{notice}</span>
            ) : invalidLooking ? (
              <span className="text-red-500">{phoneCheck.error}</span>
            ) : (
              <span className="text-gray-400">
                {country.name}: {phoneHint(country)}
              </span>
            )}
            <span className={`shrink-0 tabular-nums ${phoneCheck.ok ? 'font-semibold text-green-600 dark:text-green-400' : 'text-gray-400'}`}>
              {phoneCheck.ok ? '✓ ' : ''}
              {digits.length}/{country.max}
            </span>
          </div>
        </>
      ) : (
        <input
          id={`${idPrefix}-email`}
          ref={inputRef}
          type="email"
          inputMode="email"
          autoComplete="username"
          value={field.email}
          onChange={(e) => onChange({ ...field, email: e.target.value })}
          placeholder="you@example.com"
          aria-invalid={!!error}
          aria-describedby={describedBy}
          className={`w-full px-3.5 py-2.5 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 ${boxClass} ${borderClass}`}
        />
      )}
    </div>
  );
}
