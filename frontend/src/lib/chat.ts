import type { MessageView, RoomCard, RoomType } from '@/api/types';

/** Spec section 8: a message has 1 to 300 characters (counted like the backend: by code point, after trimming). */
export const MAX_MESSAGE = 300;

export function messageLength(text: string): number {
  return [...text.trim()].length;
}

/** The backend's own messages, so the inline error reads the same before and after sending. */
export function messageError(text: string): string | null {
  const n = messageLength(text);
  if (n === 0) return 'Message cannot be empty.';
  if (n > MAX_MESSAGE) return `Max 300 characters (${n}/300).`;
  return null;
}

export type ChatFilter = 'all' | 'direct' | 'rooms';

/** All / Direct / Rooms and the search box (title or interest, case-insensitive). */
export function filterRooms(rooms: RoomCard[], filter: ChatFilter, query: string): RoomCard[] {
  const q = query.trim().toLowerCase();
  return rooms.filter((r) => {
    if (filter === 'direct' && r.type !== 'PEER') return false;
    if (filter === 'rooms' && r.type === 'PEER') return false;
    return !q || r.title.toLowerCase().includes(q) || (r.interest ?? '').toLowerCase().includes(q);
  });
}

const SECTION: Record<RoomType, string> = {
  LOBBY: 'LOBBY',
  INTEREST: 'INTEREST ROOMS',
  ORGANIZATION: 'MY ORGANIZATIONS',
  PEER: 'DIRECT',
};

/** The list's sections in the wireframe's order; empty ones are left out. */
export function roomSections(rooms: RoomCard[]): { title: string; rooms: RoomCard[] }[] {
  const order: RoomType[] = ['LOBBY', 'INTEREST', 'ORGANIZATION', 'PEER'];
  return order
    .map((type) => ({ title: SECTION[type], rooms: rooms.filter((r) => r.type === type) }))
    .filter((s) => s.rooms.length > 0);
}

/** The line under a room's name in the conversation header. */
export function roomSubtitle(type: RoomType): string {
  switch (type) {
    case 'LOBBY':
      return 'Open to all students';
    case 'INTEREST':
      return 'Interest room';
    case 'ORGANIZATION':
      return 'Organization room';
    case 'PEER':
      return 'Connected through Peer Matching';
  }
}

/** The list preview: "Sender: text" for rooms, just the text for Direct chats. */
export function roomPreview(room: RoomCard): string {
  if (room.locked) return 'Join this interest to access';
  if (!room.lastMessage) return 'No messages yet.';
  return room.type === 'PEER' ? room.lastMessage.message : `${room.lastMessage.senderName}: ${room.lastMessage.message}`;
}

/** "Design is locked. Add this interest ..." -> title and body of the locked panel. */
export function splitLocked(message: string | undefined, interest: string | undefined): { title: string; body: string } {
  const fallback = { title: `${interest ?? 'This room'} is locked`, body: 'Add this interest to your profile to join this room.' };
  if (!message) return fallback;
  const cut = message.indexOf('. ');
  return cut < 0 ? { title: message.replace(/\.$/, ''), body: fallback.body } : { title: message.slice(0, cut), body: message.slice(cut + 2) };
}

/** Adds new messages, drops ones already held (polling can overlap a send), keeps them oldest first. */
export function mergeMessages(held: MessageView[], incoming: MessageView[]): MessageView[] {
  if (incoming.length === 0) return held;
  const byId = new Map(held.map((m) => [m.id, m]));
  incoming.forEach((m) => byId.set(m.id, m));
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

const MANILA = 8 * 3600 * 1000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function clock(d: Date): string {
  const h = d.getUTCHours();
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Message time in Manila: "10:42 AM", "Yesterday, 10:42 AM", then "03 Oct, 10:42 AM". */
export function messageTime(isoInstant: string, now: Date = new Date()): string {
  const t = new Date(isoInstant);
  if (Number.isNaN(t.getTime())) return '';
  const local = new Date(t.getTime() + MANILA);
  const days = Math.floor((now.getTime() + MANILA) / 86_400_000) - Math.floor((t.getTime() + MANILA) / 86_400_000);
  if (days <= 0) return clock(local);
  if (days === 1) return `Yesterday, ${clock(local)}`;
  return `${String(local.getUTCDate()).padStart(2, '0')} ${MONTHS[local.getUTCMonth()]}, ${clock(local)}`;
}
