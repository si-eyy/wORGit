import type { GenerationResult } from '@/api/types';
import {
  attendanceChanges, EVENT_ROLE, generationSummary, joinNames, notEligibleNote, roomLabel, validateEvent,
} from '@/lib/events';
import { canOpen } from '@/nav/items';
import { eventHref, eventNewHref } from '@/nav/routes';

describe('AD-08 room labels (p32)', () => {
  it('names the room type like the wireframe', () => {
    expect(roomLabel({ type: 'ORGANIZATION', title: 'Developers Guild' })).toBe('Developers Guild (organization)');
    expect(roomLabel({ type: 'INTEREST', title: 'Technology' })).toBe('Technology (interest room)');
    expect(roomLabel({ type: 'LOBBY', title: 'Lobby' })).toBe('Lobby');
  });
});

describe('AD-11 certificates', () => {
  it('lists the absent participants as not eligible (p35)', () => {
    expect(notEligibleNote([{ fullName: 'Alex Rivera', attended: true }, { fullName: 'Sam Perez', attended: false }]))
      .toBe('Sam Perez is not eligible (no recorded attendance).');
    expect(notEligibleNote([{ fullName: 'A', attended: false }, { fullName: 'B', attended: false }, { fullName: 'C', attended: false }]))
      .toBe('A, B and C are not eligible (no recorded attendance).');
    expect(notEligibleNote([{ fullName: 'A', attended: true }])).toBeNull();
    expect(joinNames([])).toBe('');
  });

  it('uses the spec sentence for every absent participant (section 8)', () => {
    const view = { certificateId: 'CERT-0003', title: 'Certificate of Participation', studentName: 'Mika', text: '', eventTitle: 'X', organizationName: 'Y', dateIssued: '2026-12-01', type: 'Participation' };
    const r: GenerationResult = { created: [view, { ...view, certificateId: 'CERT-0004' }], alreadyIssued: 1, notEligible: ['Sam Perez'] };
    expect(generationSummary(r)).toBe(
      'Created 2 certificates. 1 was already issued. Sam Perez has no recorded attendance, so no certificate was created.',
    );
    expect(generationSummary({ created: [], alreadyIssued: 3, notEligible: [] })).toBe('No new certificates were created. 3 were already issued.');
    expect(generationSummary({ created: [view], alreadyIssued: 0, notEligible: [] })).toBe('Created 1 certificate.');
  });

  it('labels the event roles', () => {
    expect(EVENT_ROLE).toEqual({ ORGANIZER: 'Organizer', ATTENDEE: 'Attendee' });
  });
});

describe('AD-11 Save attendance', () => {
  const saved = [
    { studentId: 'a', attended: true },
    { studentId: 'b', attended: false },
    { studentId: 'c', attended: false },
  ];
  it('sends only the rows that differ from what is saved', () => {
    expect(attendanceChanges(saved, { b: true, c: false })).toEqual([{ studentId: 'b', attended: true }]);
    expect(attendanceChanges(saved, {})).toEqual([]);
  });
  it('ignores pending values of someone no longer listed', () => {
    expect(attendanceChanges(saved, { gone: true })).toEqual([]);
  });
});

describe('AD-10 Create event checks (same as the backend)', () => {
  const ok = { orgId: 'dg', title: 'Hackathon 2026', eventDate: '2026-03-12', description: '' };
  it('accepts a complete form, past dates included', () => {
    expect(validateEvent(ok)).toEqual({});
  });
  it('needs a title, an organization and a real date', () => {
    expect(validateEvent({ orgId: '', title: '  ', eventDate: '', description: '' })).toEqual({
      orgId: 'Choose an organization.',
      title: 'Title is required.',
      eventDate: 'Date is required.',
    });
    expect(validateEvent({ ...ok, eventDate: '2026-02-30' }).eventDate).toMatch(/YYYY-MM-DD/);
    expect(validateEvent({ ...ok, eventDate: '12/03/2026' }).eventDate).toMatch(/YYYY-MM-DD/);
  });
  it('limits title and description to 250 characters', () => {
    expect(validateEvent({ ...ok, title: 'x'.repeat(251) }).title).toBe('Title must be 250 characters or fewer');
    expect(validateEvent({ ...ok, title: 'x'.repeat(250) }).title).toBeUndefined();
    expect(validateEvent({ ...ok, description: 'é'.repeat(251) }).description).toBe('Description must be 250 characters or fewer');
  });
});

describe('4B access per role (section 3)', () => {
  it('System Administrator and Facilitator get Events and Chat Moderation', () => {
    for (const role of ['SYSTEM_ADMINISTRATOR', 'ORGANIZATION_FACILITATOR'] as const) {
      expect(canOpen(role, '/admin/chat-moderation')).toBe(true);
      expect(canOpen(role, '/admin/events')).toBe(true);
      expect(canOpen(role, '/admin/events/new')).toBe(true);
      expect(canOpen(role, '/admin/events/e1')).toBe(true);
      expect(canOpen(role, '/admin/profile')).toBe(true);
    }
  });
  it('Adviser and students do not', () => {
    for (const role of ['FACULTY_ADVISER', 'STUDENT'] as const) {
      expect(canOpen(role, '/admin/chat-moderation')).toBe(false);
      expect(canOpen(role, '/admin/events/e1')).toBe(false);
    }
    expect(canOpen('FACULTY_ADVISER', '/admin/profile')).toBe(true);
  });
  it('builds the event links', () => {
    expect(eventHref('e 1')).toBe('/admin/events/e%201');
    expect(eventHref('e1', { tab: 'certificates', created: true })).toBe('/admin/events/e1?tab=certificates&created=1');
    expect(eventNewHref()).toBe('/admin/events/new');
    expect(eventNewHref('dg')).toBe('/admin/events/new?org=dg');
  });
});
