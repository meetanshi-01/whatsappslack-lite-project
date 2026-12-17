import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor, within, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.jsx';

const T = { timeout: 8000 };
// the chat-list row for a contact (matched by its name text, so group rows that merely mention them don't count)
const rowOf = (name) => within(screen.getByRole('navigation', { name: 'Conversation list' })).getByText(name, { selector: 'span.truncate' }).closest('button');

function mount(path = '/signup') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

async function fillSignup(user, { phone, name, birthdate, password = 'secret1' }) {
  const phoneInput = await screen.findByLabelText(/phone number/i, {}, T).catch(() => document.querySelector('#signup-phone'));
  await user.type(document.querySelector('#signup-phone'), phone);
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.type(await screen.findByLabelText('Your name', {}, T), name);
  await user.click(screen.getByRole('button', { name: 'Next' }));
  const bd = await screen.findByLabelText(/date of birth/i, {}, T);
  if (birthdate) fireEvent.change(bd, { target: { value: birthdate } });
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.type(await screen.findByLabelText('Password', { selector: 'input#password' }, T), password);
  await user.type(screen.getByLabelText('Confirm password'), password);
  await user.click(screen.getByRole('button', { name: 'Create account' }));
}

async function dismissWelcome(user) {
  await user.click(await screen.findByRole('button', { name: /start chatting/i }, T));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: /welcome/i })).not.toBeInTheDocument(), T);
}

describe('WhatsAppSlack Lite', () => {
  it('signup with birthday → welcome → cake icon + birthday notice → wish sends GIF', async () => {
    const user = userEvent.setup();
    mount();
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: '1998-04-02' });

    expect(await screen.findByText(/Welcome,/, {}, T)).toBeInTheDocument();
    expect(screen.getByText('Rohan')).toBeInTheDocument();
    await dismissWelcome(user);

    // sidebar cake on Priya (seeded birthday = today)
    await screen.findByText('Priya Sharma', { selector: 'span.truncate' }, T);
    const priyaRow = rowOf('Priya Sharma');
    expect(within(priyaRow).getByLabelText(/Birthday today: Priya Sharma/)).toBeInTheDocument();
    // Arjun has no birthday today
    const arjunRow = rowOf('Arjun Mehta');
    expect(within(arjunRow).queryByLabelText(/Birthday today/)).toBeNull();

    // in-app notification
    expect(await screen.findByText(/It's Priya Sharma's birthday today!/, {}, T)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Wish Priya/ }));

    // wish (text + GIF) is sent into Priya's chat, encrypted, with ticks
    expect(await screen.findByText(/Happy Birthday, Priya!/, {}, T)).toBeInTheDocument();
    expect(await screen.findByAltText('Happy birthday.gif', {}, T)).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByLabelText(/Delivered|Read/).length).toBeGreaterThan(0), T);
    // header shows the cake too
    expect(screen.getByRole('img', { name: 'Birthday today' })).toBeInTheDocument();
    // notice is gone after acting on it
    expect(screen.queryByText(/It's Priya Sharma's birthday today!/)).toBeNull();
  });

  it('phone field blocks impossible first digits and caps length; rejects short numbers', async () => {
    const user = userEvent.setup();
    mount();
    const input = document.querySelector('#signup-phone');
    await user.type(input, '5');
    expect(input.value).toBe('');                       // India numbers start 6-9
    expect(await screen.findByText(/start with 6–9/)).toBeInTheDocument();
    await user.type(input, '98765432109999');
    expect(input.value).toBe('9876543210');             // capped at 10
    await user.clear(input);
    await user.type(input, '98765');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/10 digits/);
  });

  it('chat lock: needs passkey, hides chat, rejects wrong passkey, unlocks, relocks on leave', async () => {
    const user = userEvent.setup();
    mount();
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: '' });
    await dismissWelcome(user);
    // dismiss the birthday notice and the own-birthday prompt
    await user.click(await screen.findByRole('button', { name: /Dismiss birthday notification/ }, T));
    await user.click(await screen.findByRole('button', { name: 'Not now' }, T));

    await user.click(rowOf('Arjun Mehta'));
    await user.click(await screen.findByRole('button', { name: 'Chat menu' }, T));
    await user.click(screen.getByRole('menuitem', { name: /Lock chat/ }));

    // first time → create passkey (weak ones refused)
    const dlg = await screen.findByRole('dialog', { name: /Create a passkey/ }, T);
    await user.type(within(dlg).getByLabelText('Passkey'), '1111');
    await user.type(within(dlg).getByLabelText('Confirm passkey'), '1111');
    await user.click(within(dlg).getByRole('button', { name: 'Save passkey' }));
    expect(await within(dlg).findByRole('alert')).toHaveTextContent(/repetitive/);
    await user.clear(within(dlg).getByLabelText('Passkey'));
    await user.clear(within(dlg).getByLabelText('Confirm passkey'));
    await user.type(within(dlg).getByLabelText('Passkey'), '4821');
    await user.type(within(dlg).getByLabelText('Confirm passkey'), '4821');
    await user.click(within(dlg).getByRole('button', { name: 'Save passkey' }));

    // locked screen replaces the chat; sidebar hides the preview
    expect(await screen.findByText('This chat is locked', {}, T)).toBeInTheDocument();
    expect(screen.queryByLabelText('Type a message')).toBeNull();
    expect(within(rowOf('Arjun Mehta')).getByText('Locked chat')).toBeInTheDocument();

    // wrong then right passkey
    await user.type(screen.getByLabelText('Passkey'), '0000');
    await user.click(screen.getByRole('button', { name: 'Unlock chat' }));
    expect(await screen.findByText(/Incorrect passkey\. 4 tries left/, {}, T)).toBeInTheDocument();
    await user.type(screen.getByLabelText('Passkey'), '4821');
    await user.click(screen.getByRole('button', { name: 'Unlock chat' }));
    expect(await screen.findByLabelText('Type a message', {}, T)).toBeInTheDocument();

    // leaving the chat locks it again
    await user.click(rowOf('Priya Sharma'));
    await user.click(rowOf('Arjun Mehta'));
    expect(await screen.findByText('This chat is locked', {}, T)).toBeInTheDocument();

    // "Locked" filter lists it
    await user.click(screen.getByRole('tab', { name: 'Locked' }));
    expect(rowOf('Arjun Mehta')).toBeInTheDocument();
    expect(screen.queryByText('Priya Sharma', { selector: 'span.truncate' })).toBeNull();
  });

  it('account switcher: add a second account, switch back and forth, log out of one', async () => {
    const user = userEvent.setup();
    mount();
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: '1998-04-02' });
    await dismissWelcome(user);

    await user.click(await screen.findByRole('button', { name: /Account: Rohan Verma/ }, T));
    await user.click(screen.getByRole('menuitem', { name: /Add account/ }));
    expect(await screen.findByRole('heading', { name: 'Add account' }, T)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Create an account/ }));

    await fillSignup(user, { phone: '9123456780', name: 'Neha Test', birthdate: '' });
    expect(await screen.findByText(/Welcome,/, {}, T)).toBeInTheDocument();
    expect(screen.getByText('Neha')).toBeInTheDocument();
    await dismissWelcome(user);

    // menu now offers Rohan
    await user.click(await screen.findByRole('button', { name: /Account: Neha Test/ }, T));
    const rohan = await screen.findByRole('menuitem', { name: /Rohan Verma/ }, T);
    await user.click(rohan);
    expect(await screen.findByText(/Switched to/, {}, T)).toBeInTheDocument();
    await dismissWelcome(user);
    // Rohan's own settings/contacts load (Priya's seeded birthday cake still there)
    expect(await screen.findByRole('button', { name: /Account: Rohan Verma/ }, T)).toBeInTheDocument();

    // log out of Rohan → falls back to Neha
    await user.click(screen.getByRole('button', { name: /Account: Rohan Verma/ }));
    await user.click(screen.getByRole('menuitem', { name: /Log out of Rohan/ }));
    expect(await screen.findByText(/Switched to/, {}, T)).toBeInTheDocument();
    await dismissWelcome(user);
    await user.click(screen.getByRole('button', { name: /Account: Neha Test/ }));
    expect(screen.queryByText('Switch to')).toBeNull(); // only one account left
  });

  it('stickers and GIFs send, encrypt, and show delivery ticks', async () => {
    const user = userEvent.setup();
    mount();
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: '' });
    await dismissWelcome(user);
    await user.click(await screen.findByRole('button', { name: /Dismiss birthday notification/ }, T));
    await user.click(await screen.findByRole('button', { name: 'Not now' }, T));

    await user.click(rowOf('Arjun Mehta'));
    await screen.findByLabelText('Type a message', {}, T);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Send message' })).not.toBeDisabled(), T);

    // sticker
    await user.click(screen.getByRole('button', { name: /Emoji, GIFs and stickers/ }));
    await user.click(await screen.findByRole('tab', { name: /Stickers/ }, T));
    await user.click(screen.getByRole('button', { name: 'Send sticker: Party' }));
    expect(await screen.findAllByLabelText('Sticker: Party', {}, T)).not.toHaveLength(0);

    // GIF
    await user.click(screen.getByRole('button', { name: /Emoji, GIFs and stickers/ }));
    await user.click(await screen.findByRole('tab', { name: /GIF/ }, T));
    await user.type(screen.getByLabelText('Search GIFs'), 'thanks');
    expect(screen.queryByRole('button', { name: 'Send GIF: LOL' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Send GIF: Thank you' }));
    expect(await screen.findByAltText('Thank you.gif', {}, T)).toBeInTheDocument();

    // ticks go delivered → read, and the other side replies
    await waitFor(() => expect(screen.getAllByLabelText('Read').length).toBeGreaterThan(0), T);
    // sidebar preview of the latest message
    expect(within(rowOf('Arjun Mehta')).getByText(/GIF|Sticker|😂|😍|Love|nice|Haha/i)).toBeInTheDocument();
  });

  it('skipped birthday at signup → one-time prompt → saves → contact birthday editable', async () => {
    const user = userEvent.setup();
    mount();
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: '' });
    await dismissWelcome(user);
    await user.click(await screen.findByRole('button', { name: /Dismiss birthday notification/ }, T));

    const prompt = await screen.findByRole('dialog', { name: /When's your birthday/ }, T);
    fireEvent.change(within(prompt).getByLabelText('Date of birth'), { target: { value: '1999-09-09' } });
    await user.click(within(prompt).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /When's your birthday/ })).toBeNull(), T);

    // saved on the account
    const accounts = JSON.parse(localStorage.getItem('wsl_accounts'));
    expect(Object.values(accounts)[0].birthdate).toBe('1999-09-09');

    // edit Arjun's birthday to today through Contact info → cake appears
    await user.click(rowOf('Arjun Mehta'));
    await user.click(await screen.findByRole('button', { name: /Contact info: Arjun Mehta/ }, T));
    const today = new Date(); const pad = (n) => String(n).padStart(2, '0');
    const key = `${today.getFullYear() - 30}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    fireEvent.change(await waitFor(() => { if (!document.querySelector('#ci-bday')) throw new Error('no field'); return document.querySelector('#ci-bday'); }, T), { target: { value: key } });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText(/It's their birthday today!/, {}, T)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(within(rowOf('Arjun Mehta')).getByLabelText(/Birthday today/)).toBeInTheDocument();
  });

  it('own birthday today → welcome pop-up wishes you (with age)', async () => {
    const user = userEvent.setup();
    mount();
    const t = new Date(); const pad = (n) => String(n).padStart(2, '0');
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: `${t.getFullYear() - 25}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}` });
    expect(await screen.findByText(/Happy Birthday — you're turning 25/, {}, T)).toBeInTheDocument();
  });

  it('forgot passkey: account password removes all locks; wrong password refused', async () => {
    const user = userEvent.setup();
    mount();
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: '1990-01-01' });
    await dismissWelcome(user);
    await user.click(await screen.findByRole('button', { name: /Dismiss birthday notification/ }, T));

    await user.click(rowOf('Arjun Mehta'));
    await user.click(await screen.findByRole('button', { name: 'Chat menu' }, T));
    await user.click(screen.getByRole('menuitem', { name: /Lock chat/ }));
    const dlg = await screen.findByRole('dialog', { name: /Create a passkey/ }, T);
    await user.type(within(dlg).getByLabelText('Passkey'), '4821');
    await user.type(within(dlg).getByLabelText('Confirm passkey'), '4821');
    await user.click(within(dlg).getByRole('button', { name: 'Save passkey' }));
    await screen.findByText('This chat is locked', {}, T);

    await user.click(screen.getByRole('button', { name: 'Forgot passkey?' }));
    await user.type(screen.getByLabelText('Account password'), 'wrong-one');
    await user.click(screen.getByRole('button', { name: 'Remove all locks' }));
    expect(await screen.findByText(/account password is incorrect/, {}, T)).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Account password'));
    await user.type(screen.getByLabelText('Account password'), 'secret1');
    await user.click(screen.getByRole('button', { name: 'Remove all locks' }));
    expect(await screen.findByLabelText('Type a message', {}, T)).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('wsl_settings_'))));
    expect(saved.security.lock).toBeNull();
    expect(saved.security.lockedChats).toEqual([]);
  });

  it('Settings → Chat lock: create then change passkey (needs the current one)', async () => {
    const user = userEvent.setup();
    mount();
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: '1990-01-01' });
    await dismissWelcome(user);
    await user.click(await screen.findByRole('button', { name: /Dismiss birthday notification/ }, T));

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('tab', { name: /Chat lock/ }, T));
    await user.click(screen.getByRole('button', { name: 'Create passkey' }));
    let dlg = await screen.findByRole('dialog', { name: /Create a passkey/ }, T);
    await user.type(within(dlg).getByLabelText('Passkey'), 'first-key');
    await user.type(within(dlg).getByLabelText('Confirm passkey'), 'first-key');
    await user.click(within(dlg).getByRole('button', { name: 'Save passkey' }));
    expect(await screen.findByText('Passkey is set', {}, T)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Change passkey' }));
    dlg = await screen.findByRole('dialog', { name: /Change passkey/ }, T);
    await user.type(within(dlg).getByLabelText('Current passkey'), 'nope-nope');
    await user.type(within(dlg).getByLabelText('New passkey'), 'second-key');
    await user.type(within(dlg).getByLabelText('Confirm passkey'), 'second-key');
    await user.click(within(dlg).getByRole('button', { name: 'Save passkey' }));
    expect(await within(dlg).findByRole('alert')).toHaveTextContent(/current passkey is incorrect/);
    await user.clear(within(dlg).getByLabelText('Current passkey'));
    await user.type(within(dlg).getByLabelText('Current passkey'), 'first-key');
    await user.click(within(dlg).getByRole('button', { name: 'Save passkey' }));
    expect(await screen.findByText(/Passkey changed/, {}, T)).toBeInTheDocument();
  });

  it('log out (single account) → login page → log back in with phone + password', async () => {
    const user = userEvent.setup();
    mount();
    await fillSignup(user, { phone: '9876543210', name: 'Rohan Verma', birthdate: '1990-01-01' });
    await dismissWelcome(user);
    await user.click(await screen.findByRole('button', { name: /Account: Rohan Verma/ }, T));
    await user.click(screen.getByRole('menuitem', { name: /Log out/ }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' }, T)).toBeInTheDocument();

    await user.type(document.querySelector('#login-phone'), '9876543210');
    await user.type(screen.getByLabelText('Password', { selector: 'input#password' }), 'secret1');
    await user.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText(/Welcome back,/, {}, T)).toBeInTheDocument();
  });
});
