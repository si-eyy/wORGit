import type { MessageView, RoomCard } from '@/api/types';
import { filterRooms, mergeMessages, messageError, messageLength, messageTime, roomPreview, roomSections, roomSubtitle, splitLocked } from '@/lib/chat';
import { chatHref, orgHref } from '@/nav/routes';

const room = (roomId: string, type: RoomCard['type'], title: string, extra: Partial<RoomCard> = {}): RoomCard =>
  ({ roomId, type, title, locked: false, ...extra });

const rooms: RoomCard[] = [
  room('l', 'LOBBY', 'Lobby', { lastMessage: { senderName: 'Mika S.', message: 'Hi', sentAt: '2026-11-30T01:00:00Z' } }),
  room('i1', 'INTEREST', 'Design', { interest: 'Design' }),
  room('i2', 'INTEREST', 'Advocacy', { interest: 'Advocacy', locked: true, lockedMessage: 'Advocacy is locked. Add this interest to your profile to join this room.' }),
  room('o', 'ORGANIZATION', 'Developers Guild'),
  room('p', 'PEER', 'Sam P.', { lastMessage: { senderName: 'Sam P.', message: 'Thanks!', sentAt: '2026-11-30T01:00:00Z' } }),
];

describe('messages (spec section 8: 1-300 characters)', () => {
  it('uses the backend wording', () => {
    expect(messageError('')).toBe('Message cannot be empty.');
    expect(messageError('   ')).toBe('Message cannot be empty.');
    expect(messageError('x'.repeat(300))).toBeNull();
    expect(messageError('x'.repeat(312))).toBe('Max 300 characters (312/300).');
  });

  it('counts characters like the backend (code points, trimmed)', () => {
    expect(messageLength('  hi  ')).toBe(2);
    expect(messageLength('🎉🎉')).toBe(2);
  });

  it('merges polled messages without duplicates, oldest first', () => {
    const m = (id: number) => ({ id, senderId: 's', senderName: 'S', message: String(id), sentAt: '', mine: false }) as MessageView;
    expect(mergeMessages([m(1), m(2)], [m(2), m(3)]).map((x) => x.id)).toEqual([1, 2, 3]);
    expect(mergeMessages([m(5)], [m(3), m(4)]).map((x) => x.id)).toEqual([3, 4, 5]);
  });

  it('message times in Manila', () => {
    const now = new Date('2026-11-30T20:00:00+08:00');
    expect(messageTime('2026-11-30T10:42:00+08:00', now)).toBe('10:42 AM');
    expect(messageTime('2026-11-30T00:05:00+08:00', now)).toBe('12:05 AM');
    expect(messageTime('2026-11-29T22:15:00+08:00', now)).toBe('Yesterday, 10:15 PM');
    expect(messageTime('2026-10-03T12:00:00+08:00', now)).toBe('03 Oct, 12:00 PM');
  });
});

describe('chat list (ST-05)', () => {
  it('All / Direct / Rooms and search', () => {
    expect(filterRooms(rooms, 'direct', '').map((r) => r.roomId)).toEqual(['p']);
    expect(filterRooms(rooms, 'rooms', '').map((r) => r.roomId)).toEqual(['l', 'i1', 'i2', 'o']);
    expect(filterRooms(rooms, 'all', 'DEV').map((r) => r.roomId)).toEqual(['o']);
  });

  it('sections in the wireframe order', () => {
    expect(roomSections(rooms).map((s) => s.title)).toEqual(['LOBBY', 'INTEREST ROOMS', 'MY ORGANIZATIONS', 'DIRECT']);
    expect(roomSections([rooms[4]]).map((s) => s.title)).toEqual(['DIRECT']);
  });

  it('previews: "Sender: text", plain text for Direct, the locked hint', () => {
    expect(roomPreview(rooms[0])).toBe('Mika S.: Hi');
    expect(roomPreview(rooms[4])).toBe('Thanks!');
    expect(roomPreview(rooms[2])).toBe('Join this interest to access');
    expect(roomPreview(rooms[1])).toBe('No messages yet.');
  });

  it('locked panel text (p20)', () => {
    expect(splitLocked(rooms[2].lockedMessage, 'Advocacy')).toEqual({
      title: 'Advocacy is locked',
      body: 'Add this interest to your profile to join this room.',
    });
    expect(splitLocked(undefined, 'Design').title).toBe('Design is locked');
  });

  it('header subtitles', () => {
    expect(roomSubtitle('LOBBY')).toBe('Open to all students');
    expect(roomSubtitle('PEER')).toBe('Connected through Peer Matching');
  });

  it('links', () => {
    expect(chatHref('abc')).toBe('/chats?room=abc');
    expect(chatHref()).toBe('/chats');
    expect(orgHref('dg')).toBe('/organizations/dg');
  });
});
