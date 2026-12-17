const now = Date.now();
const minsAgo = (m) => new Date(now - m * 60000).toISOString();

export const initialConversations = [
  {
    id: 'c1',
    name: 'Priya Sharma',
    avatar: 'PS',
    online: true,
    unread: 2,
    messages: [
      { id: 'c1-m1', sender: 'them', text: 'Hey! Did you check the design files I sent?', timestamp: minsAgo(58), status: 'sent' },
      { id: 'c1-m2', sender: 'me', text: 'Yes, looking at them now. Colors look great.', timestamp: minsAgo(55), status: 'sent' },
      { id: 'c1-m3', sender: 'them', text: 'Awesome, let me know if you want changes.', timestamp: minsAgo(50), status: 'sent' },
    ],
  },
  {
    id: 'c2',
    name: 'Arjun Mehta',
    avatar: 'AM',
    online: false,
    unread: 0,
    messages: [
      { id: 'c2-m1', sender: 'them', text: 'Standup moved to 10:30 tomorrow.', timestamp: minsAgo(200), status: 'sent' },
      { id: 'c2-m2', sender: 'me', text: 'Got it, thanks for the heads up!', timestamp: minsAgo(195), status: 'sent' },
    ],
  },
  {
    id: 'c3',
    name: 'Design Team',
    avatar: '🎨',
    isGroup: true,
    members: ['c1', 'c2', 'c4'],
    online: true,
    unread: 5,
    messages: [
      { id: 'c3-m1', sender: 'them', senderId: 'c1', senderName: 'Priya Sharma', text: 'New mockups are in the shared folder.', timestamp: minsAgo(20), status: 'sent' },
    ],
  },
  {
    id: 'c4',
    name: 'Neha Kapoor',
    avatar: 'NK',
    online: false,
    unread: 0,
    messages: [
      { id: 'c4-m1', sender: 'them', text: 'Can we reschedule our 1:1?', timestamp: minsAgo(1440), status: 'sent' },
      { id: 'c4-m2', sender: 'me', text: 'Sure, how about Thursday?', timestamp: minsAgo(1430), status: 'sent' },
    ],
  },
];
