import React, { useEffect, useRef, useState } from 'react';
import { formatContactDisplay } from '../utils/phone.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSettings } from '../context/SettingsContext.jsx';
import Avatar, { AVATAR_COLORS, AVATAR_EMOJIS } from './Avatar.jsx';
import AddContactModal from './AddContactModal.jsx';
import CreateGroupModal from './CreateGroupModal.jsx';
import PasskeyDialog from './PasskeyDialog.jsx';
import { MIN_BIRTHDATE, formatBirthdate, maxBirthdate, validateBirthdate } from '../utils/birthday.js';
import { verifyPasskey } from '../utils/lock.js';
import { resizeImageToDataUrl } from '../utils/avatar.js';
import {
  MESSAGE_TONE_OPTIONS,
  RINGTONE_OPTIONS,
  playMessageTone,
  previewRingtone,
  unlockAudio,
} from '../utils/sounds.js';
import { ensureIdentity, isE2EESupported, keyFingerprint, regenerateIdentity, UNSUPPORTED_MESSAGE } from '../utils/e2ee.js';
import { notificationPermission, requestNotificationPermission } from '../utils/notify.js';

const TABS = [
  { key: 'profile', label: 'Profile', icon: '👤' },
  { key: 'contacts', label: 'Contacts', icon: '👥' },
  { key: 'notifications', label: 'Notifications', icon: '🔔' },
  { key: 'sounds', label: 'Ringtones', icon: '🎵' },
  { key: 'blocked', label: 'Blocked', icon: '🚫' },
  { key: 'lock', label: 'Chat lock', icon: '🔒' },
  { key: 'security', label: 'Security', icon: '🔐' },
];

const inputClass =
  'w-full rounded-lg border border-gray-300 px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100';
const labelClass = 'mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300';
const sectionTitle = 'text-base font-bold text-gray-900 dark:text-gray-50';
const mutedText = 'text-sm text-gray-500 dark:text-gray-400';

function Switch({ checked, onChange, label, description, disabled }) {
  return (
    <div className={`flex items-center justify-between gap-4 py-3 ${disabled ? 'opacity-50' : ''}`}>
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{label}</p>
        {description && <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${
          checked ? 'bg-brand-500' : 'bg-gray-300 dark:bg-gray-600'
        }`}
      >
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}

/* ------------------------------ Profile ------------------------------ */

function ProfileTab() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user.name);
  const [bio, setBio] = useState(user.bio || '');
  const [birthdate, setBirthdate] = useState(user.birthdate || '');
  const [avatar, setAvatar] = useState(user.avatar || null);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const fileRef = useRef(null);

  const touch = () => { setSaved(false); setError(''); };

  const pickEmoji = (emoji) => {
    setAvatar({ type: 'emoji', emoji, color: avatar?.color || AVATAR_COLORS[0] });
    touch();
  };
  const pickColor = (color) => {
    setAvatar({ type: 'emoji', emoji: avatar?.emoji || '😎', color });
    touch();
  };

  const handlePhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return setError('Please choose an image file.');
    if (file.size > 8 * 1024 * 1024) return setError('Image must be smaller than 8 MB.');
    try {
      const image = await resizeImageToDataUrl(file);
      setAvatar({ type: 'image', image });
      touch();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const result = await updateProfile({ name, bio, avatar, birthdate });
    if (!result.success) return setError(result.error);
    setError('');
    setSaved(true);
  };

  return (
    <form onSubmit={handleSave} noValidate className="space-y-6">
      <div>
        <h3 className={sectionTitle}>Your profile</h3>
        <p className={mutedText}>This is how others see you in chats.</p>
      </div>

      {/* Avatar */}
      <div className="flex flex-col gap-5 sm:flex-row">
        <div className="flex flex-col items-center gap-2">
          <Avatar avatar={avatar} name={name} size="h-24 w-24" text="text-3xl" fallbackClass="bg-brand-500 text-white" />
          <button type="button" onClick={() => fileRef.current?.click()} className="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Upload photo
          </button>
          {avatar && (
            <button type="button" onClick={() => { setAvatar(null); touch(); }} className="text-xs text-gray-500 hover:underline">
              Use initials
            </button>
          )}
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={handlePhoto} />
        </div>

        <div className="min-w-0 flex-1">
          <p className={labelClass}>Pick an avatar</p>
          <div className="grid grid-cols-8 gap-1" role="group" aria-label="Avatar emoji">
            {AVATAR_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => pickEmoji(emoji)}
                aria-label={`Use ${emoji}`}
                aria-pressed={avatar?.type === 'emoji' && avatar.emoji === emoji}
                className={`grid aspect-square place-items-center rounded-lg text-xl transition hover:scale-110 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800 ${
                  avatar?.type === 'emoji' && avatar.emoji === emoji ? 'bg-brand-50 ring-2 ring-brand-500 dark:bg-gray-800' : ''
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
          <p className={`${labelClass} mt-3`}>Background</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Avatar background color">
            {AVATAR_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => pickColor(color)}
                aria-label="Choose background color"
                aria-pressed={avatar?.type === 'emoji' && avatar.color === color}
                className={`h-8 w-8 rounded-full bg-gradient-to-br ${color} focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 ${
                  avatar?.type === 'emoji' && avatar.color === color ? 'ring-2 ring-gray-900 ring-offset-2 dark:ring-white dark:ring-offset-gray-900' : ''
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="profile-name" className={labelClass}>Name</label>
        <input id="profile-name" type="text" value={name} maxLength={40} onChange={(e) => { setName(e.target.value); touch(); }} className={inputClass} />
      </div>

      <div>
        <label htmlFor="profile-bio" className={labelClass}>Bio</label>
        <textarea
          id="profile-bio"
          rows={3}
          value={bio}
          maxLength={140}
          onChange={(e) => { setBio(e.target.value); touch(); }}
          placeholder="Tell people a little about yourself…"
          className={`${inputClass} resize-none`}
        />
        <p className="mt-1 text-right text-xs text-gray-400">{bio.length}/140</p>
      </div>

      <div>
        <label htmlFor="profile-birthdate" className={labelClass}>
          Birthday <span className="font-normal text-gray-400">(optional)</span>
        </label>
        <input
          id="profile-birthdate"
          type="date"
          min={MIN_BIRTHDATE}
          max={maxBirthdate()}
          value={birthdate}
          onChange={(e) => { setBirthdate(e.target.value); touch(); }}
          aria-invalid={!validateBirthdate(birthdate).ok}
          className={inputClass}
        />
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          {birthdate && validateBirthdate(birthdate).ok
            ? `${formatBirthdate(birthdate)} · your contacts get a 🎂 reminder on your day.`
            : 'Add it so your contacts get a 🎂 reminder on your birthday.'}
        </p>
      </div>

      <div>
        <p className={labelClass}>Email / phone</p>
        <p className="rounded-lg bg-gray-100 px-3.5 py-2.5 text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">{formatContactDisplay(user.contact)}</p>
      </div>

      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}

      <div className="flex items-center gap-3">
        <button type="submit" className="rounded-lg bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900">
          Save changes
        </button>
        {saved && <span role="status" className="animate-pop-in text-sm font-medium text-green-600 dark:text-green-400">✓ Saved</span>}
      </div>
    </form>
  );
}

/* ------------------------------ Contacts ------------------------------ */

function ContactsTab() {
  const { contacts, removeContact } = useSettings();
  const [adding, setAdding] = useState(false);
  const [grouping, setGrouping] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className={sectionTitle}>Contacts</h3>
          <p className={mutedText}>
            You have <strong className="text-gray-900 dark:text-gray-100">{contacts.filter((c) => !c.isGroup).length}</strong> people
            and <strong className="text-gray-900 dark:text-gray-100">{contacts.filter((c) => c.isGroup).length}</strong> groups.
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button type="button" onClick={() => setAdding(true)} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900">
            ＋ Add contact
          </button>
          <button type="button" onClick={() => setGrouping(true)} className="rounded-lg border border-brand-500 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-brand-400 dark:hover:bg-gray-800">
            👥 New group
          </button>
        </div>
      </div>

      {contacts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
          <p className="text-3xl" aria-hidden="true">👥</p>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">No contacts yet. Add someone to start chatting.</p>
        </div>
      ) : (
        <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
          {contacts.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-500 font-semibold text-white ${c.isGroup ? 'text-xl' : 'text-sm'}`}>{c.avatar}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{c.name}</p>
                <p className="truncate text-xs text-gray-500 dark:text-gray-400">
                  {c.isGroup ? `Group · ${c.members.length + 1} participants` : `${c.contact ? formatContactDisplay(c.contact) : 'Saved contact'}${c.birthday ? ` · 🎂 ${formatBirthdate(c.birthday).replace(/ \d{4}$/, '')}` : ''}`}
                </p>
              </div>
              {confirmId === c.id ? (
                <div className="flex shrink-0 items-center gap-2">
                  <button type="button" onClick={() => { removeContact(c.id); setConfirmId(null); }} className="rounded-md bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500">
                    {c.isGroup ? 'Delete' : 'Remove'}
                  </button>
                  <button type="button" onClick={() => setConfirmId(null)} className="rounded-md px-2 py-1.5 text-xs font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">
                    Cancel
                  </button>
                </div>
              ) : (
                <button type="button" onClick={() => setConfirmId(c.id)} aria-label={`${c.isGroup ? 'Delete group' : 'Remove'} ${c.name}`} className="shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 dark:hover:bg-red-900/20">
                  {c.isGroup ? 'Delete' : 'Remove'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {adding && <AddContactModal onClose={() => setAdding(false)} />}
      {grouping && <CreateGroupModal onClose={() => setGrouping(false)} onAddContact={() => setAdding(true)} />}
    </div>
  );
}

/* ---------------------------- Notifications ---------------------------- */

function NotificationsTab() {
  const { notifications, updateNotifications } = useSettings();
  const [permission, setPermission] = useState(notificationPermission);

  const toggleMessages = async (on) => {
    updateNotifications({ messages: on });
    if (on) setPermission(await requestNotificationPermission());
  };

  const permissionText = {
    granted: 'Browser notifications are allowed.',
    denied: 'Browser notifications are blocked. Enable them in your browser’s site settings.',
    default: 'Browser notifications have not been enabled yet.',
    unsupported: 'This browser does not support notifications.',
  }[permission];

  return (
    <div>
      <h3 className={sectionTitle}>Notifications</h3>
      <p className={mutedText}>Choose how you want to be alerted.</p>

      <p className="mb-1 mt-5 text-xs font-semibold uppercase tracking-wide text-gray-400">Messages</p>
      <div className="divide-y divide-gray-100 dark:divide-gray-800">
        <Switch label="Message notifications" description="Alert me when a new message arrives." checked={notifications.messages} onChange={toggleMessages} />
        <Switch label="Message sound" description="Play a tone for incoming messages." checked={notifications.messageSound} disabled={!notifications.messages} onChange={(v) => updateNotifications({ messageSound: v })} />
        <Switch label="Show message preview" description="Include the message text in browser notifications." checked={notifications.preview} disabled={!notifications.messages} onChange={(v) => updateNotifications({ preview: v })} />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-gray-50 px-4 py-3 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">
        <span>{permissionText}</span>
        {permission === 'default' && (
          <button type="button" onClick={async () => setPermission(await requestNotificationPermission())} className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Enable now
          </button>
        )}
      </div>

      <p className="mb-1 mt-6 text-xs font-semibold uppercase tracking-wide text-gray-400">Calls</p>
      <div className="divide-y divide-gray-100 dark:divide-gray-800">
        <Switch label="Call notifications" description="Ring and show a screen for incoming calls." checked={notifications.calls} onChange={(v) => updateNotifications({ calls: v })} />
        <Switch label="Vibrate on incoming calls" description="Works on phones and devices that support vibration." checked={notifications.vibrate} disabled={!notifications.calls} onChange={(v) => updateNotifications({ vibrate: v })} />
      </div>
    </div>
  );
}

/* ------------------------------ Ringtones ------------------------------ */

function ToneList({ name, options, value, onSelect, onPreview }) {
  return (
    <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-700" role="radiogroup" aria-label={name}>
      {options.map((opt) => {
        const selected = value === opt.id;
        const silent = opt.id === 'silent' || opt.id === 'none';
        return (
          <li key={opt.id} className="flex items-center gap-3 px-4 py-2.5">
            <label className="flex flex-1 cursor-pointer items-center gap-3 text-sm text-gray-900 dark:text-gray-100">
              <input
                type="radio"
                name={name}
                checked={selected}
                onChange={() => { onSelect(opt.id); onPreview(opt.id); }}
                className="h-4 w-4 accent-brand-500"
              />
              {opt.label}
            </label>
            {!silent && (
              <button type="button" onClick={() => onPreview(opt.id)} aria-label={`Preview ${opt.label}`} className="grid h-8 w-8 place-items-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800">
                ▶
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SoundsTab({ onSimulateCall }) {
  const { sounds, notifications, updateSounds } = useSettings();
  const [simError, setSimError] = useState('');

  const previewCall = (id) => { unlockAudio(); previewRingtone(id, sounds.volume); };
  const previewMsg = (id) => { unlockAudio(); playMessageTone(id, sounds.volume); };

  const simulate = () => {
    unlockAudio();
    const result = onSimulateCall();
    if (!result.ok) setSimError(result.error);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className={sectionTitle}>Ringtones &amp; sounds</h3>
        <p className={mutedText}>Pick tones for calls and messages. Tap ▶ to preview.</p>
      </div>

      <div>
        <label htmlFor="volume" className={labelClass}>Volume — {sounds.volume}%</label>
        <input
          id="volume"
          type="range"
          min="0"
          max="100"
          step="5"
          value={sounds.volume}
          onChange={(e) => updateSounds({ volume: Number(e.target.value) })}
          onMouseUp={() => previewMsg(sounds.messageTone === 'none' ? 'ding' : sounds.messageTone)}
          onTouchEnd={() => previewMsg(sounds.messageTone === 'none' ? 'ding' : sounds.messageTone)}
          className="w-full accent-brand-500"
        />
      </div>

      <div>
        <p className={labelClass}>Call ringtone</p>
        <ToneList name="ringtone" options={RINGTONE_OPTIONS} value={sounds.ringtone} onSelect={(id) => updateSounds({ ringtone: id })} onPreview={previewCall} />
      </div>

      <div>
        <p className={labelClass}>Message tone</p>
        <ToneList name="messageTone" options={MESSAGE_TONE_OPTIONS} value={sounds.messageTone} onSelect={(id) => updateSounds({ messageTone: id })} onPreview={previewMsg} />
      </div>

      <div className="rounded-2xl bg-gray-50 p-4 dark:bg-gray-800">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Try it out</p>
        <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">Simulate an incoming call to hear your ringtone and see the call screen.</p>
        <button
          type="button"
          onClick={simulate}
          disabled={!notifications.calls}
          className="mt-3 rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:focus:ring-offset-gray-800"
        >
          📞 Simulate incoming call
        </button>
        {!notifications.calls && <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">Turn on call notifications to test this.</p>}
        {simError && <p role="alert" className="mt-2 text-xs text-red-500">{simError}</p>}
      </div>
    </div>
  );
}

/* ------------------------------ Blocked ------------------------------ */

function BlockedTab() {
  const { blocked, contacts, unblockContact } = useSettings();
  const people = blocked.map((id) => contacts.find((c) => c.id === id)).filter(Boolean);

  return (
    <div className="space-y-5">
      <div>
        <h3 className={sectionTitle}>Blocked contacts</h3>
        <p className={mutedText}>
          Blocked contacts can't message or call you, and you can't message or call them. To block someone, open their chat, tap ⋮ and choose <strong>Block</strong>.
        </p>
      </div>

      {people.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center dark:border-gray-700">
          <p className="text-3xl" aria-hidden="true">🚫</p>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">You haven't blocked anyone.</p>
        </div>
      ) : (
        <>
          <p className={mutedText}>
            <strong className="text-gray-900 dark:text-gray-100">{people.length}</strong> blocked {people.length === 1 ? 'contact' : 'contacts'}
          </p>
          <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
            {people.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gray-400 text-sm font-semibold text-white">{c.avatar}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-gray-900 dark:text-gray-100">{c.name}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">{c.contact ? formatContactDisplay(c.contact) : 'Saved contact'}</p>
                </div>
                <button type="button" onClick={() => unblockContact(c.id)} aria-label={`Unblock ${c.name}`} className="shrink-0 rounded-md border border-brand-500 px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-50 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:text-brand-400 dark:hover:bg-gray-800">
                  Unblock
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/* ------------------------------ Chat lock ------------------------------ */

function LockTab() {
  const { security, contacts, setLockRecord, clearLock, setChatLocked } = useSettings();
  const [dialog, setDialog] = useState(null); // 'set' | 'change'
  const [removing, setRemoving] = useState(false);
  const [current, setCurrent] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const hasLock = !!security.lock;
  const locked = security.lockedChats.map((id) => contacts.find((c) => c.id === id)).filter(Boolean);

  const removePasskey = async (e) => {
    e.preventDefault();
    if (!(await verifyPasskey(current, security.lock))) return setError('That passkey is incorrect.');
    clearLock();
    setRemoving(false);
    setCurrent('');
    setError('');
    setNotice('Passkey removed. All chats are unlocked.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className={sectionTitle}>Chat lock</h3>
        <p className={mutedText}>Hide chosen chats behind a passkey. They show as “Locked chat” in your list and open only after you enter it.</p>
      </div>

      <div className={`flex items-start gap-3 rounded-2xl p-4 ${hasLock ? 'bg-green-50 dark:bg-green-900/20' : 'bg-gray-50 dark:bg-gray-800'}`}>
        <span className="text-2xl" aria-hidden="true">{hasLock ? '🔒' : '🔓'}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{hasLock ? 'Passkey is set' : 'No passkey yet'}</p>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            {hasLock ? `${locked.length} locked ${locked.length === 1 ? 'chat' : 'chats'}. Chats lock again when you leave them or switch tabs.` : 'Create a passkey, then lock any chat from its ⋮ menu.'}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {hasLock ? (
              <>
                <button type="button" onClick={() => setDialog('change')} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500">Change passkey</button>
                <button type="button" onClick={() => { setRemoving((v) => !v); setError(''); setNotice(''); }} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20">Remove passkey…</button>
              </>
            ) : (
              <button type="button" onClick={() => setDialog('set')} className="rounded-lg bg-brand-500 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500">Create passkey</button>
            )}
          </div>
          {removing && (
            <form onSubmit={removePasskey} className="mt-3 space-y-2" noValidate>
              <label htmlFor="remove-passkey" className="block text-xs font-medium text-gray-600 dark:text-gray-300">Enter your passkey to remove it (this unlocks all chats)</label>
              <div className="flex gap-2">
                <input id="remove-passkey" type="password" autoComplete="current-password" value={current} onChange={(e) => { setCurrent(e.target.value); setError(''); }} className={inputClass} />
                <button type="submit" disabled={!current} className="shrink-0 rounded-lg bg-red-500 px-4 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50">Remove</button>
              </div>
            </form>
          )}
          {error && <p role="alert" className="mt-2 text-xs text-red-500">{error}</p>}
          {notice && <p role="status" className="mt-2 text-xs font-medium text-green-600 dark:text-green-400">✓ {notice}</p>}
        </div>
      </div>

      {hasLock && (
        <div>
          <p className={labelClass}>Locked chats</p>
          {locked.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-gray-300 p-5 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
              Nothing locked yet. Open a chat, tap ⋮ and choose <strong>Lock chat</strong>.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 dark:divide-gray-800 dark:border-gray-700">
              {locked.map((c) => (
                <li key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-500 font-semibold text-white ${c.isGroup ? 'text-lg' : 'text-xs'}`}>{c.avatar}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900 dark:text-gray-100">{c.name}</span>
                  <button type="button" onClick={() => setChatLocked(c.id, false)} aria-label={`Remove lock from ${c.name}`} className="shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold text-red-500 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 dark:hover:bg-red-900/20">Unlock</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <p className="rounded-xl bg-gray-50 p-3 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
        The passkey is stored only as a salted hash on this device. Chat lock hides chats on screen — your messages are separately protected by end-to-end encryption.
      </p>

      {dialog && (
        <PasskeyDialog
          mode={dialog}
          currentRecord={security.lock}
          onClose={() => setDialog(null)}
          onSave={(record) => { setLockRecord(record); setDialog(null); setNotice(dialog === 'change' ? 'Passkey changed.' : 'Passkey created. Lock a chat from its ⋮ menu.'); }}
        />
      )}
    </div>
  );
}

/* ------------------------------ Security ------------------------------ */

function SecurityTab() {
  const { user, publishPublicKey } = useAuth();
  const { security, contacts } = useSettings();
  const supported = isE2EESupported();
  const [fingerprint, setFingerprint] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supported) return undefined;
    let cancelled = false;
    ensureIdentity(user.id)
      .then((id) => keyFingerprint(id.publicJwk))
      .then((fp) => !cancelled && setFingerprint(fp))
      .catch(() => !cancelled && setError('Could not read your encryption key.'));
    return () => { cancelled = true; };
  }, [supported, user.id, done]);

  const people = contacts.filter((c) => !c.isGroup);
  const verifiedCount = people.filter((c) => security.verified[c.id]).length;

  const reset = async () => {
    setBusy(true);
    setError('');
    try {
      const identity = await regenerateIdentity(user.id);
      publishPublicKey(identity.publicJwk);
      setDone(true);
      setConfirming(false);
    } catch {
      setError('Could not generate new keys. Please try again.');
    }
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className={sectionTitle}>Security &amp; encryption</h3>
        <p className={mutedText}>Your conversations are protected by end-to-end encryption.</p>
      </div>

      <div className={`flex items-start gap-3 rounded-2xl p-4 ${supported ? 'bg-green-50 dark:bg-green-900/20' : 'bg-red-50 dark:bg-red-900/20'}`}>
        <span className="text-2xl" aria-hidden="true">{supported ? '🔒' : '⚠️'}</span>
        <div>
          <p className={`text-sm font-semibold ${supported ? 'text-green-800 dark:text-green-300' : 'text-red-700 dark:text-red-300'}`}>
            {supported ? 'End-to-end encryption is on' : 'Encryption unavailable'}
          </p>
          <p className={`mt-0.5 text-xs ${supported ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
            {supported
              ? 'It protects every chat and cannot be turned off. Messages are never sent unencrypted.'
              : UNSUPPORTED_MESSAGE}
          </p>
        </div>
      </div>

      {supported && (
        <>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl bg-gray-50 p-4 text-sm dark:bg-gray-800">
            <dt className="text-gray-500 dark:text-gray-400">Your key</dt>
            <dd className="font-mono text-gray-900 dark:text-gray-100">{fingerprint || '…'}</dd>
            <dt className="text-gray-500 dark:text-gray-400">Algorithms</dt>
            <dd className="text-gray-900 dark:text-gray-100">ECDH P-256 · HKDF-SHA-256 · AES-256-GCM</dd>
            <dt className="text-gray-500 dark:text-gray-400">Private key</dt>
            <dd className="text-gray-900 dark:text-gray-100">Stored on this device only, non-exportable</dd>
            <dt className="text-gray-500 dark:text-gray-400">Verified chats</dt>
            <dd className="text-gray-900 dark:text-gray-100">{verifiedCount} of {people.length} contacts</dd>
          </dl>

          <p className="text-xs text-gray-500 dark:text-gray-400">
            Open a chat and tap the 🔒 icon to see its security code and compare it with your contact.
          </p>

          <div className="rounded-2xl border border-red-200 p-4 dark:border-red-900/50">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">Reset encryption keys</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Creates a brand-new key pair. Every security code changes and all verifications are cleared, so you'll need to verify your contacts again.
            </p>
            {confirming ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={reset} disabled={busy} className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-60 dark:focus:ring-offset-gray-900">
                  {busy ? 'Generating…' : 'Yes, reset my keys'}
                </button>
                <button type="button" onClick={() => setConfirming(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">Cancel</button>
              </div>
            ) : (
              <button type="button" onClick={() => { setConfirming(true); setDone(false); }} className="mt-3 rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20">
                Reset keys…
              </button>
            )}
            {done && <p role="status" className="mt-3 text-xs font-medium text-green-600 dark:text-green-400">✓ New keys generated. Security codes have changed.</p>}
            {error && <p role="alert" className="mt-3 text-xs text-red-500">{error}</p>}
          </div>
        </>
      )}
    </div>
  );
}

/* ------------------------------- Modal ------------------------------- */

export default function SettingsModal({ onClose, onSimulateCall, initialTab = 'profile' }) {
  const [tab, setTab] = useState(initialTab);
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => {
      // the nested "Add contact" dialog handles its own Escape
      if (e.key === 'Escape' && !document.querySelector('[aria-labelledby="add-contact-title"], [aria-labelledby="new-group-title"]')) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/50 p-0 backdrop-blur-sm sm:p-4" onMouseDown={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onMouseDown={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-3xl animate-pop-in flex-col overflow-hidden bg-white shadow-2xl dark:bg-gray-900 sm:h-[min(42rem,92vh)] sm:rounded-3xl"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-700">
          <h2 id="settings-title" className="text-lg font-bold text-gray-900 dark:text-gray-50">⚙️ Settings</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close settings" className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:hover:bg-gray-800">
            ✕
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
          <nav className="flex shrink-0 gap-1 overflow-x-auto border-b border-gray-200 p-2 dark:border-gray-700 sm:w-52 sm:flex-col sm:border-b-0 sm:border-r sm:p-3" aria-label="Settings sections" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 ${
                  tab === t.key
                    ? 'bg-brand-50 text-brand-700 dark:bg-gray-800 dark:text-brand-400'
                    : 'text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800'
                }`}
              >
                <span aria-hidden="true">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </nav>

          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin p-5 sm:p-6" role="tabpanel">
            {tab === 'profile' && <ProfileTab />}
            {tab === 'contacts' && <ContactsTab />}
            {tab === 'notifications' && <NotificationsTab />}
            {tab === 'sounds' && <SoundsTab onSimulateCall={onSimulateCall} />}
            {tab === 'blocked' && <BlockedTab />}
            {tab === 'lock' && <LockTab />}
            {tab === 'security' && <SecurityTab />}
          </div>
        </div>
      </div>
    </div>
  );
}
