/**
 * Phone-number support: country calling codes, per-country mobile number rules,
 * input sanitising, validation and display formatting.
 *
 * Numbers are stored in E.164 form ("+919876543210"). Validation checks the
 * FORMAT of a mobile number for the chosen country (length + allowed leading
 * digits). It cannot confirm that a number is real or currently in use.
 */

const flagOf = (iso) => String.fromCodePoint(...[...iso].map((ch) => 0x1f1e6 + ch.charCodeAt(0) - 65));

// [iso, name, dial, minLen, maxLen, allowedFirstDigits, fullRegex?, usesTrunkZero?, groupSizes?]
const RAW = [
  ['IN', 'India', '91', 10, 10, '6789', null, false, [5, 5]],
  ['US', 'United States', '1', 10, 10, '23456789', /^[2-9]\d{2}[2-9]\d{6}$/, false, [3, 3, 4]],
  ['CA', 'Canada', '1', 10, 10, '23456789', /^[2-9]\d{2}[2-9]\d{6}$/, false, [3, 3, 4]],
  ['GB', 'United Kingdom', '44', 10, 10, '7', null, true, [4, 6]],
  ['PK', 'Pakistan', '92', 10, 10, '3', null, true, [3, 7]],
  ['BD', 'Bangladesh', '880', 10, 10, '1', /^1[3-9]\d{8}$/, true, [4, 6]],
  ['NP', 'Nepal', '977', 10, 10, '9', /^9[78]\d{8}$/, false, [3, 7]],
  ['LK', 'Sri Lanka', '94', 9, 9, '7', null, true, [2, 7]],
  ['BT', 'Bhutan', '975', 8, 8, '17', /^(17|77)\d{6}$/, false, [4, 4]],
  ['MV', 'Maldives', '960', 7, 7, '79', null, false, [3, 4]],
  ['AF', 'Afghanistan', '93', 9, 9, '7', null, true, [2, 7]],
  ['AE', 'United Arab Emirates', '971', 9, 9, '5', null, true, [2, 7]],
  ['SA', 'Saudi Arabia', '966', 9, 9, '5', null, true, [2, 7]],
  ['QA', 'Qatar', '974', 8, 8, '3567', null, false, [4, 4]],
  ['KW', 'Kuwait', '965', 8, 8, '569', null, false, [4, 4]],
  ['OM', 'Oman', '968', 8, 8, '79', null, false, [4, 4]],
  ['BH', 'Bahrain', '973', 8, 8, '3', null, false, [4, 4]],
  ['EG', 'Egypt', '20', 10, 10, '1', /^1[0125]\d{8}$/, true, [3, 7]],
  ['TR', 'Turkey', '90', 10, 10, '5', null, true, [3, 3, 4]],
  ['NG', 'Nigeria', '234', 10, 10, '789', null, true, [3, 3, 4]],
  ['ZA', 'South Africa', '27', 9, 9, '678', null, true, [2, 3, 4]],
  ['KE', 'Kenya', '254', 9, 9, '71', null, true, [3, 3, 3]],
  ['AU', 'Australia', '61', 9, 9, '4', null, true, [3, 3, 3]],
  ['NZ', 'New Zealand', '64', 8, 10, '2', null, true, null],
  ['SG', 'Singapore', '65', 8, 8, '89', null, false, [4, 4]],
  ['MY', 'Malaysia', '60', 9, 10, '1', null, true, null],
  ['ID', 'Indonesia', '62', 9, 12, '8', null, true, null],
  ['PH', 'Philippines', '63', 10, 10, '9', null, true, [3, 3, 4]],
  ['TH', 'Thailand', '66', 9, 9, '689', null, true, [2, 3, 4]],
  ['VN', 'Vietnam', '84', 9, 9, '35789', null, true, [3, 3, 3]],
  ['CN', 'China', '86', 11, 11, '1', /^1[3-9]\d{9}$/, false, [3, 4, 4]],
  ['JP', 'Japan', '81', 10, 10, '789', /^[789]0\d{8}$/, true, [2, 4, 4]],
  ['KR', 'South Korea', '82', 9, 10, '1', null, true, null],
  ['RU', 'Russia', '7', 10, 10, '9', null, false, [3, 3, 4]],
  ['DE', 'Germany', '49', 10, 11, '1', /^1[5-7]\d{8,9}$/, true, null],
  ['FR', 'France', '33', 9, 9, '67', null, true, [1, 2, 2, 2, 2]],
  ['IT', 'Italy', '39', 9, 10, '3', null, false, null],
  ['ES', 'Spain', '34', 9, 9, '67', null, false, [3, 3, 3]],
  ['NL', 'Netherlands', '31', 9, 9, '6', null, true, [1, 8]],
  ['IE', 'Ireland', '353', 9, 9, '8', null, true, [2, 3, 4]],
  ['BR', 'Brazil', '55', 11, 11, '123456789', /^[1-9]{2}9\d{8}$/, false, [2, 5, 4]],
  ['MX', 'Mexico', '52', 10, 10, '123456789', null, false, [3, 3, 4]],
];

export const COUNTRIES = RAW.map(([iso, name, dial, min, max, first, re, trunk, group]) => ({
  iso, name, dial, min, max, first, re, trunk, group, flag: flagOf(iso),
}));

export const DEFAULT_ISO = 'IN';
const byIso = new Map(COUNTRIES.map((c) => [c.iso, c]));
export const getCountry = (iso) => byIso.get(iso) || byIso.get(DEFAULT_ISO);

/** Countries sorted for the picker: India first, then A–Z. */
export const COUNTRY_OPTIONS = [
  byIso.get('IN'),
  ...COUNTRIES.filter((c) => c.iso !== 'IN').sort((a, b) => a.name.localeCompare(b.name)),
];

/* ------------------------------ helpers ------------------------------ */

function describeDigits(chars) {
  const digits = [...new Set(chars.split(''))].sort();
  const parts = [];
  for (let i = 0; i < digits.length; ) {
    let j = i;
    while (j + 1 < digits.length && Number(digits[j + 1]) === Number(digits[j]) + 1) j += 1;
    parts.push(j - i >= 2 ? `${digits[i]}–${digits[j]}` : digits.slice(i, j + 1).join(', '));
    i = j + 1;
  }
  return parts.join(', ');
}

export function lengthText(country) {
  return country.min === country.max ? `${country.min}` : `${country.min}–${country.max}`;
}

/** e.g. "10 digits, starting with 6–9" */
export function phoneHint(country) {
  const starts = country.first ? `, starting with ${describeDigits(country.first)}` : '';
  return `${lengthText(country)} digits${starts}`;
}

/**
 * Cleans what the user typed/pasted into national-number digits for `country`.
 * - keeps digits only
 * - understands a pasted "+<code>…" number and reports the country it belongs to
 * - drops a leading trunk "0" (07700… → 7700…)
 * - refuses a first digit the country never uses
 * - caps the length
 * Returns { digits, iso, notice }.
 */
export function normalizeNational(country, raw) {
  let target = country;
  let digits = String(raw).replace(/\D/g, '');
  let notice = '';

  if (String(raw).trim().startsWith('+')) {
    for (const n of [3, 2, 1]) {
      const prefix = digits.slice(0, n);
      const match =
        (country.dial === prefix && country) || COUNTRIES.find((c) => c.dial === prefix);
      if (match) {
        target = match;
        digits = digits.slice(prefix.length);
        break;
      }
    }
  } else if (digits.length > target.max && digits.startsWith(target.dial)) {
    digits = digits.slice(target.dial.length); // pasted with the code but no "+"
  }

  if (target.trunk && digits.startsWith('0')) digits = digits.replace(/^0+/, '');

  if (digits && target.first && !target.first.includes(digits[0])) {
    notice = `${target.name} mobile numbers start with ${describeDigits(target.first)}.`;
    digits = '';
  }

  if (digits.length > target.max) {
    digits = digits.slice(0, target.max);
    notice = `${target.name} numbers have at most ${target.max} digits.`;
  }
  return { digits, iso: target.iso, notice };
}

export function validatePhone(country, digits) {
  if (!digits) return { ok: false, error: 'Enter your phone number.' };
  if (digits.length < country.min) {
    return { ok: false, error: `Mobile numbers in ${country.name} have ${lengthText(country)} digits — you've entered ${digits.length}.` };
  }
  if (digits.length > country.max) {
    return { ok: false, error: `Mobile numbers in ${country.name} have at most ${country.max} digits.` };
  }
  if (country.first && !country.first.includes(digits[0])) {
    return { ok: false, error: `${country.name} mobile numbers start with ${describeDigits(country.first)}.` };
  }
  if (country.re && !country.re.test(digits)) {
    return { ok: false, error: `That doesn't look like a valid ${country.name} mobile number (${phoneHint(country)}).` };
  }
  return { ok: true, error: '' };
}

export const toE164 = (country, digits) => `+${country.dial}${digits}`;

/** Splits "+919876543210" into { country, national } (null if the code is unknown). */
export function parseE164(value) {
  if (!/^\+\d{6,16}$/.test(value || '')) return null;
  const digits = value.slice(1);
  for (const n of [3, 2, 1]) {
    const dial = digits.slice(0, n);
    const candidates = COUNTRIES.filter((c) => c.dial === dial);
    if (candidates.length) {
      const national = digits.slice(n);
      const country = candidates.find((c) => validatePhone(c, national).ok) || candidates[0];
      return { country, national };
    }
  }
  return null;
}

export function formatPhone(e164) {
  const parsed = parseE164(e164);
  if (!parsed) return e164;
  const { country, national } = parsed;
  const sizes = country.group && country.group.reduce((a, b) => a + b, 0) === national.length ? country.group : null;
  let parts;
  if (sizes) {
    let i = 0;
    parts = sizes.map((n) => { const part = national.slice(i, i + n); i += n; return part; });
  } else {
    parts = national.match(/.{1,3}/g) || [national];
  }
  return `+${country.dial} ${parts.join(' ')}`;
}

/** Pretty text for any stored contact (phone → "+91 98765 43210", email unchanged). */
export function formatContactDisplay(contact = '') {
  return contact.startsWith('+') ? formatPhone(contact) : contact;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isValidEmail = (v) => EMAIL_REGEX.test((v || '').trim());

/** Validates an already-assembled contact string: an E.164 phone number or an email. */
export function validateContactString(value) {
  const v = (value || '').trim();
  if (!v) return { ok: false, error: 'Enter a phone number or email.' };
  if (v.includes('@')) {
    return isValidEmail(v) ? { ok: true, value: v.toLowerCase() } : { ok: false, error: 'Enter a valid email address.' };
  }
  const compact = v.replace(/[\s-]/g, '');
  const parsed = parseE164(compact);
  if (!parsed) return { ok: false, error: 'Phone numbers need a country code, e.g. +91 98765 43210.' };
  const check = validatePhone(parsed.country, parsed.national);
  return check.ok ? { ok: true, value: compact } : { ok: false, error: check.error };
}
