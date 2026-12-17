import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, waitFor, within, renderHook, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../src/App.jsx';
import useLiveLocation from '../src/hooks/useLiveLocation.js';

const T = { timeout: 9000 };
const rowOf = (name) => within(screen.getByRole('navigation', { name: 'Conversation list' })).getByText(name, { selector: 'span.truncate' }).closest('button');
const liveBanner = () => screen.queryAllByRole('status').find((el) => /Sharing live location/.test(el.textContent));

function mount() {
  return render(<MemoryRouter initialEntries={['/signup']}><App /></MemoryRouter>);
}

async function signupAndOpenChat(user, who = 'Arjun Mehta') {
  await user.type(document.querySelector('#signup-phone'), '9876543210');
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.type(await screen.findByLabelText('Your name', {}, T), 'Rohan Verma');
  await user.click(screen.getByRole('button', { name: 'Next' }));
  await user.click(await screen.findByRole('button', { name: 'Next' }, T)); // skip birthday
  await user.type(await screen.findByLabelText('Password', { selector: 'input#password' }, T), 'secret1');
  await user.type(screen.getByLabelText('Confirm password'), 'secret1');
  await user.click(screen.getByRole('button', { name: 'Create account' }));
  await user.click(await screen.findByRole('button', { name: /start chatting/i }, T));
  await user.click(await screen.findByRole('button', { name: /Dismiss birthday notification/ }, T));
  await user.click(await screen.findByRole('button', { name: 'Not now' }, T));
  await user.click(rowOf(who));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Send message' })).not.toBeDisabled(), T);
}

async function openLocationSheet(user) {
  await user.click(screen.getByRole('button', { name: /Attach photo, video, document or location/ }));
  await user.click(screen.getByRole('menuitem', { name: /Location/ }));
  return screen.findByRole('dialog', { name: /Share location/ }, T);
}

describe('Block, view-once and live location', () => {
  it('block: confirm → input & calls disappear, list shows 🚫, Settings lists them, unblock restores', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);

    expect(screen.getByRole('button', { name: /Video call Arjun Mehta/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Chat menu' }));
    await user.click(screen.getByRole('menuitem', { name: /Block/ }));
    const dlg = await screen.findByRole('alertdialog', { name: /Block Arjun Mehta\?/ }, T);
    await user.click(within(dlg).getByRole('button', { name: 'Block' }));

    expect(await screen.findByText(/You blocked/, {}, T)).toBeInTheDocument();
    expect(screen.queryByLabelText('Type a message')).toBeNull();
    expect(screen.queryByRole('button', { name: /Video call/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Voice call/ })).toBeNull();
    const row = rowOf('Arjun Mehta');
    expect(within(row).getByLabelText('Blocked')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Settings' }));
    await user.click(await screen.findByRole('tab', { name: /Blocked/ }, T));
    expect(await screen.findByText('Arjun Mehta', { selector: 'p' }, T)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Unblock Arjun Mehta' }));
    expect(await screen.findByText(/You haven't blocked anyone/, {}, T)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close settings' }));

    expect(await screen.findByLabelText('Type a message', {}, T)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Video call Arjun Mehta/ })).toBeInTheDocument();
  });

  it('block from Contact info works too', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);
    await user.click(screen.getByRole('button', { name: /Contact info: Arjun Mehta/ }));
    await user.click(await screen.findByRole('button', { name: /Block Arjun/ }, T));
    await user.click(within(await screen.findByRole('alertdialog', {}, T)).getByRole('button', { name: 'Block' }));
    expect(await screen.findByText(/You blocked/, {}, T)).toBeInTheDocument();
  });

  it('view-once: toggle, send; sender sees placeholder then "Opened"; their view-once opens exactly once', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);

    const fileInput = document.querySelector('input[type="file"][accept*="image"]');
    await user.upload(fileInput, new File(['pixels'], 'holiday.png', { type: 'image/png' }));
    const toggle = await screen.findByRole('switch', { name: /View once/ }, T);
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('button', { name: 'Send message' }));

    expect(await screen.findByLabelText(/Photo, view once/, {}, T)).toBeInTheDocument();
    expect(screen.queryByAltText('holiday.png')).toBeNull();           // no way to see it again
    const btn = await screen.findByRole('button', { name: /View once (photo|video)\. Tap to open/ }, { timeout: 12000 });
    await user.click(btn);
    const viewer = await screen.findByRole('dialog', { name: /View once/ }, T);
    expect(viewer.querySelector('img,video')).not.toBeNull();
    expect(within(viewer).getByText(/disappears when you close it/)).toBeInTheDocument();
    await user.click(within(viewer).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: /View once/ })).toBeNull(), T);
    expect(screen.queryByRole('button', { name: /View once (photo|video)\. Tap to open/ })).toBeNull();
    expect(screen.getAllByText('Opened').length).toBeGreaterThan(0);
  });

  it('view-once toggle is not offered for documents', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);
    const docInput = document.querySelector('input[type="file"]:not([accept])');
    await user.upload(docInput, new File(['pdf'], 'notes.pdf', { type: 'application/pdf' }));
    expect(await screen.findByRole('list', { name: 'Attachments to send' }, T)).toBeInTheDocument();
    expect(screen.queryByRole('switch', { name: /View once/ })).toBeNull();
  });

  it('location: pick current vs live; current sends a one-time map with nothing to stop', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);
    const sheet = await openLocationSheet(user);
    expect(within(sheet).getByText('Send your current location')).toBeInTheDocument();
    expect(within(sheet).getByText('Share live location')).toBeInTheDocument();
    await user.click(within(sheet).getByText('Send your current location'));
    await user.click(await within(sheet).findByRole('button', { name: 'Send current location' }, T));
    expect(await screen.findByText(/Shared location/, {}, T)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Stop sharing' })).toBeNull();
  });

  it('live location: 30 min / 12 hours, banner, updates, stop any moment', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);
    const sheet = await openLocationSheet(user);
    await user.click(within(sheet).getByText('Share live location'));

    const radios = within(sheet).getAllByRole('radio');
    expect(radios.map((r) => r.closest('label').textContent)).toEqual(['30 minutes', '12 hours']);
    expect(radios[0]).toBeChecked();
    await user.click(radios[1]);
    await user.click(within(sheet).getByRole('button', { name: 'Start sharing' }));

    expect(await screen.findByText('Live location', { selector: 'p' }, T)).toBeInTheDocument();
    const banner = liveBanner();
    expect(banner).toBeTruthy();
    expect(banner.textContent).toMatch(/Arjun Mehta/);
    expect(banner.textContent).toMatch(/11 h 59 min left|12 h left/);
    expect(globalThis.__geo.watchers.size).toBe(1);
    expect(screen.getByText(/Until .*·/)).toBeInTheDocument();

    act(() => globalThis.__geo.emit({ latitude: 30.9050, longitude: 76.4350 }));
    expect(await screen.findByText(/Updated just now/, {}, T)).toBeInTheDocument();

    // two "Stop sharing" buttons exist (bubble + banner); use the one inside the chat bubble
    const bubbleStop = screen.getAllByRole('button', { name: 'Stop sharing' }).find((b) => b.closest('[aria-label^="Chat with"]'));
    await user.click(bubbleStop);
    expect(await screen.findByText('Live location ended', {}, T)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Stop sharing' })).toBeNull();
    expect(globalThis.__geo.watchers.size).toBe(0);
    expect(liveBanner()).toBeUndefined();
  });

  it('live location can be stopped from the banner while viewing another chat', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);
    const sheet = await openLocationSheet(user);
    await user.click(within(sheet).getByText('Share live location'));
    await user.click(within(sheet).getByRole('button', { name: 'Start sharing' }));
    await screen.findByText('Live location', { selector: 'p' }, T);

    await user.click(rowOf('Priya Sharma'));
    const stop = await screen.findByRole('button', { name: 'Stop sharing' }, T);
    await user.click(stop);
    await waitFor(() => expect(globalThis.__geo.watchers.size).toBe(0), T);
    await user.click(rowOf('Arjun Mehta'));
    expect(await screen.findByText('Live location ended', {}, T)).toBeInTheDocument();
  });

  it('blocking someone ends the live location shared with them', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);
    const sheet = await openLocationSheet(user);
    await user.click(within(sheet).getByText('Share live location'));
    await user.click(within(sheet).getByRole('button', { name: 'Start sharing' }));
    await screen.findByText('Live location', { selector: 'p' }, T);
    await user.click(screen.getByRole('button', { name: 'Chat menu' }));
    await user.click(screen.getByRole('menuitem', { name: /Block/ }));
    await user.click(within(await screen.findByRole('alertdialog', {}, T)).getByRole('button', { name: 'Block' }));
    await waitFor(() => expect(globalThis.__geo.watchers.size).toBe(0), T);
    expect(liveBanner()).toBeUndefined();
  });

  it('live location: permission denied shows an error and shares nothing', async () => {
    const user = userEvent.setup();
    mount();
    await signupAndOpenChat(user);
    globalThis.__geo.denied = true;
    const sheet = await openLocationSheet(user);
    await user.click(within(sheet).getByText('Share live location'));
    await user.click(within(sheet).getByRole('button', { name: 'Start sharing' }));
    expect(await within(sheet).findByRole('alert', {}, T)).toHaveTextContent(/permission was denied/);
    expect(screen.queryByRole('button', { name: 'Stop sharing' })).toBeNull();
    expect(globalThis.__geo.watchers.size).toBe(0);
  });

  it('useLiveLocation: expires by itself, releases the GPS watcher, and cleans up on unmount', async () => {
    const { result, unmount } = renderHook(() => useLiveLocation({ userId: 'u-test', getConversation: (id) => ({ id }) }));
    act(() => result.current.startShare({ id: 'm1', convId: 'c9', durationMs: 400, coords: { latitude: 1, longitude: 2, accuracy: 5 } }));
    expect(result.current.active).toHaveLength(1);
    expect(globalThis.__geo.watchers.size).toBe(1);
    await waitFor(() => expect(result.current.shares.m1.status).toBe('expired'), { timeout: 3000 });
    expect(result.current.active).toHaveLength(0);
    expect(globalThis.__geo.watchers.size).toBe(0);

    act(() => result.current.startShare({ id: 'm2', convId: 'c9', durationMs: 60000, coords: { latitude: 1, longitude: 2, accuracy: 5 } }));
    expect(globalThis.__geo.watchers.size).toBe(1);
    unmount();
    expect(globalThis.__geo.watchers.size).toBe(0);
  });
});
