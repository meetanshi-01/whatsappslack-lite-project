import React, { useEffect, useRef, useState } from 'react';
import { useSettings } from '../context/SettingsContext.jsx';
import { MIN_BIRTHDATE, maxBirthdate } from '../utils/birthday.js';
import ContactField, { emptyContactField, validateContactField } from './ContactField.jsx';

const inputClass =
  'w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100';

export default function AddContactModal({ onClose, onAdded }) {
  const { addContact } = useSettings();
  const [name, setName] = useState('');
  const [field, setField] = useState(emptyContactField);
  const [birthday, setBirthday] = useState('');
  const [error, setError] = useState('');
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter a name (at least 2 characters).');
      return;
    }
    const checked = validateContactField(field);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    const result = addContact({ name, contact: checked.value, birthday });
    if (!result.success) {
      setError(result.error);
      return;
    }
    onAdded?.(result.contact);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm" onMouseDown={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-contact-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-sm animate-pop-in rounded-2xl bg-white p-6 shadow-2xl dark:bg-gray-900"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 id="add-contact-title" className="text-lg font-bold text-gray-900 dark:text-gray-50">Add a contact</h2>
            <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">Start a new chat with someone.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          <div>
            <label htmlFor="contact-name" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Name</label>
            <input
              id="contact-name"
              ref={nameRef}
              type="text"
              value={name}
              onChange={(e) => { setName(e.target.value); setError(''); }}
              placeholder="e.g. Rohan Verma"
              autoComplete="off"
              className={inputClass}
            />
          </div>
          <ContactField
            field={field}
            onChange={(next) => { setField(next); setError(''); }}
            idPrefix="add-contact"
            label="Phone number or email"
            error={error && error !== 'Enter a name (at least 2 characters).' ? error : ''}
            describedBy={error ? 'add-contact-error' : undefined}
          />

          <div>
            <label htmlFor="contact-birthday" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Birthday <span className="font-normal text-gray-400">(optional)</span>
            </label>
            <input
              id="contact-birthday"
              type="date"
              min={MIN_BIRTHDATE}
              max={maxBirthdate()}
              value={birthday}
              onChange={(e) => { setBirthday(e.target.value); setError(''); }}
              className={inputClass}
            />
            <p className="mt-1 text-xs text-gray-400">🎂 We'll remind you on their birthday.</p>
          </div>

          {error && <p id="add-contact-error" role="alert" className="text-xs text-red-500">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="w-1/3 rounded-lg border border-gray-300 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-300 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800">
              Cancel
            </button>
            <button type="submit" className="w-2/3 rounded-lg bg-brand-500 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900">
              Add contact
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
