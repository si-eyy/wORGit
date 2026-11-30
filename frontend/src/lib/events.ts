import type { EventRole, GenerationResult, ParticipantView, RoomCard } from '@/api/types';

import { isIsoDate } from './staff';

/** Pure helpers for AD-08 to AD-11, unit tested in staff-4b.test.ts. */

const chars = (t: string) => [...t].length;

/** AD-08 room picker: "Lobby", "Technology (interest room)", "Developers Guild (organization)" (p32). */
export function roomLabel(room: Pick<RoomCard, 'type' | 'title'>): string {
  switch (room.type) {
    case 'INTEREST':
      return `${room.title} (interest room)`;
    case 'ORGANIZATION':
      return `${room.title} (organization)`;
    default:
      return room.title;
  }
}

export const EVENT_ROLE: Record<EventRole, string> = { ORGANIZER: 'Organizer', ATTENDEE: 'Attendee' };

/** "Sam Perez", "Sam Perez and Jo Lim", "A, B and C". */
export function joinNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** p35: "Sam Perez is not eligible (no recorded attendance)." null when everyone attended. */
export function notEligibleNote(participants: Pick<ParticipantView, 'fullName' | 'attended'>[]): string | null {
  const absent = participants.filter((p) => !p.attended).map((p) => p.fullName);
  if (!absent.length) return null;
  return `${joinNames(absent)} ${absent.length === 1 ? 'is' : 'are'} not eligible (no recorded attendance).`;
}

/**
 * The banner after "Generate for all attendees". Absent participants get the spec's sentence (section 8):
 * "{name} has no recorded attendance, so no certificate was created."
 */
export function generationSummary(result: GenerationResult): string {
  const n = result.created.length;
  const parts = [n ? `Created ${n} certificate${n === 1 ? '' : 's'}.` : 'No new certificates were created.'];
  if (result.alreadyIssued) {
    parts.push(`${result.alreadyIssued} ${result.alreadyIssued === 1 ? 'was' : 'were'} already issued.`);
  }
  for (const name of result.notEligible) {
    parts.push(`${name} has no recorded attendance, so no certificate was created.`);
  }
  return parts.join(' ');
}

/** "Save attendance" sends only the rows whose Yes/No differs from what is saved. */
export function attendanceChanges(
  participants: Pick<ParticipantView, 'studentId' | 'attended'>[],
  pending: Record<string, boolean>,
): { studentId: string; attended: boolean }[] {
  return participants
    .filter((p) => p.studentId in pending && pending[p.studentId] !== p.attended)
    .map((p) => ({ studentId: p.studentId, attended: pending[p.studentId] }));
}

export interface EventErrors {
  orgId?: string;
  title?: string;
  eventDate?: string;
  description?: string;
}

/** AD-10 checks, the same as the backend's (title required, 250 characters, any real date). */
export function validateEvent(input: { orgId: string; title: string; eventDate: string; description: string }): EventErrors {
  const e: EventErrors = {};
  if (!input.orgId) e.orgId = 'Choose an organization.';
  const title = input.title.trim();
  if (!title) e.title = 'Title is required.';
  else if (chars(title) > 250) e.title = 'Title must be 250 characters or fewer';
  const date = input.eventDate.trim();
  if (!date) e.eventDate = 'Date is required.';
  else if (!isIsoDate(date)) e.eventDate = 'Use the date format YYYY-MM-DD, for example 2026-03-12.';
  if (chars(input.description.trim()) > 250) e.description = 'Description must be 250 characters or fewer';
  return e;
}
