/**
 * Birthday helpers. Dates are stored as "YYYY-MM-DD" and compared in the
 * user's LOCAL time zone (never UTC, so a birthday doesn't flip at odd hours).
 */
const MIN_YEAR = 1900;
const pad = (n) => String(n).padStart(2, '0');

export const toDateKey = (date = new Date()) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Latest allowed value for <input type="date"> (today). */
export const maxBirthdate = () => toDateKey(new Date());
export const MIN_BIRTHDATE = `${MIN_YEAR}-01-01`;

function parse(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null; // e.g. 31 Feb
  return { y, mo, d, date };
}

/** Returns { ok, error }. Empty is allowed only when `required` is false. */
export function validateBirthdate(value, { required = false, now = new Date() } = {}) {
  if (!value) return required ? { ok: false, error: 'Enter your date of birth.' } : { ok: true, error: '' };
  const p = parse(value);
  if (!p) return { ok: false, error: 'Enter a valid date.' };
  if (p.y < MIN_YEAR) return { ok: false, error: `Year must be ${MIN_YEAR} or later.` };
  if (value > toDateKey(now)) return { ok: false, error: "A birthday can't be in the future." };
  return { ok: true, error: '' };
}

const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** True when today is this date's day and month. 29 Feb is celebrated on 28 Feb in non-leap years. */
export function isBirthdayToday(value, now = new Date()) {
  const p = parse(value);
  if (!p) return false;
  const m = now.getMonth() + 1;
  const d = now.getDate();
  if (p.mo === 2 && p.d === 29 && !isLeap(now.getFullYear())) return m === 2 && d === 28;
  return p.mo === m && p.d === d;
}

/** The age someone turns today (null if the year is unknown/invalid). */
export function ageToday(value, now = new Date()) {
  const p = parse(value);
  return p ? now.getFullYear() - p.y : null;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "10 December 1998" */
export function formatBirthdate(value) {
  const p = parse(value);
  return p ? `${p.d} ${MONTHS[p.mo - 1]} ${p.y}` : '';
}

/** Contacts (not groups) whose birthday is today. */
export function birthdaysToday(contacts, now = new Date()) {
  return contacts.filter((c) => !c.isGroup && c.birthday && isBirthdayToday(c.birthday, now));
}
