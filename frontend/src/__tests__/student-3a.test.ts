import type { WeekDay } from '@/api/types';
import { dateParts, initials, members, pickIndex, relativeTime, shortDate } from '@/lib/format';
import { dayBreakdown, todayIndex } from '@/lib/week';
import { canOpen } from '@/nav/items';
import { notificationTarget } from '@/nav/notification-target';

describe('dates and names (ST-01, ST-02, ST-09)', () => {
  it('short dates as in the wireframes', () => {
    expect(shortDate('2026-10-03')).toBe('03 Oct');
    expect(shortDate('2026-03-12')).toBe('12 Mar');
    expect(shortDate('not a date')).toBe('not a date');
    expect(dateParts('2026-03-02')).toEqual({ day: '2', month: 'Mar' });
  });

  it('relative times: minutes, hours, yesterday, then the date (Manila days)', () => {
    const now = new Date('2026-11-30T10:00:00+08:00');
    expect(relativeTime('2026-11-30T09:59:40+08:00', now)).toBe('just now');
    expect(relativeTime('2026-11-30T09:58:00+08:00', now)).toBe('2 min ago');
    expect(relativeTime('2026-11-30T08:30:00+08:00', now)).toBe('1 h ago');
    // 23:30 yesterday in Manila is still "yesterday" although it is only 10.5 hours ago
    expect(relativeTime('2026-11-29T23:30:00+08:00', now)).toBe('yesterday');
    expect(relativeTime('2026-10-03T12:00:00+08:00', now)).toBe('03 Oct');
    // just after midnight Manila (16:10 UTC the day before) belongs to the Manila day
    expect(relativeTime('2026-11-27T16:10:00Z', now)).toBe('28 Nov');
  });

  it('initials tile and member count', () => {
    expect(initials('Developers Guild')).toBe('DG');
    expect(initials('Campus Media Network')).toBe('CM');
    expect(initials('green')).toBe('GR');
    expect(initials('  ')).toBe('?');
    expect(members(1)).toBe('1 member');
    expect(members(42)).toBe('42 members');
  });

  it('an organization keeps the same pastel', () => {
    const id = '3f1c2a8e-0000-4000-8000-000000000001';
    expect(pickIndex(id, 4)).toBe(pickIndex(id, 4));
    expect(pickIndex(id, 4)).toBeGreaterThanOrEqual(0);
    expect(pickIndex(id, 4)).toBeLessThan(4);
  });
});

describe('notifications open the related screen (spec section 6)', () => {
  it('student', () => {
    expect(notificationTarget('STUDENT', 'PEER_CONNECTION')?.href).toBe('/peers?tab=connected');
    expect(notificationTarget('STUDENT', 'APPLICATION')?.href).toBe('/organizations?tab=applications');
    expect(notificationTarget('STUDENT', 'ACHIEVEMENT')?.href).toBe('/report');
    expect(notificationTarget('STUDENT', 'AVATAR')?.href).toBe('/profile');
    expect(notificationTarget('STUDENT', 'MEMBERSHIP')).toEqual({ href: '/organizations?tab=mine', hint: 'Open My organizations' });
    expect(notificationTarget('ORGANIZATION_FACILITATOR', 'MEMBERSHIP')).toBeNull();
  });

  it('staff: applications open AD-06; peer and achievement types only mark read', () => {
    expect(notificationTarget('ORGANIZATION_FACILITATOR', 'APPLICATION')?.href).toBe('/admin/applications');
    expect(notificationTarget('FACULTY_ADVISER', 'APPLICATION')?.href).toBe('/admin/applications');
    expect(notificationTarget('FACULTY_ADVISER', 'AVATAR')?.href).toBe('/admin/profile');
    expect(notificationTarget('ORGANIZATION_FACILITATOR', 'PEER_CONNECTION')).toBeNull();
    expect(notificationTarget('FACULTY_ADVISER', 'ACHIEVEMENT')).toBeNull();
  });

  it('every target is a page the role may open', () => {
    for (const type of ['PEER_CONNECTION', 'APPLICATION', 'ACHIEVEMENT', 'AVATAR', 'MEMBERSHIP'] as const) {
      for (const role of ['STUDENT', 'ORGANIZATION_FACILITATOR', 'FACULTY_ADVISER'] as const) {
        const t = notificationTarget(role, type);
        if (t) expect(canOpen(role, t.href.split('?')[0])).toBe(true);
      }
    }
  });

  it('the organization detail page belongs to the student menu', () => {
    expect(canOpen('STUDENT', '/organizations/3f1c2a8e-0000-4000-8000-000000000001')).toBe(true);
    expect(canOpen('FACULTY_ADVISER', '/organizations/3f1c2a8e-0000-4000-8000-000000000001')).toBe(false);
  });
});

describe('weekly chart (ST-01)', () => {
  const day = (d: string, points?: number, o = 0, m = 0, p = 0): WeekDay =>
    ({ date: d, day: 'Mon', points, organizations: o, messages: m, peers: p });

  it('opens on today: the last day with points', () => {
    const week = [day('1', 4), day('2', 0), day('3', 12), day('4'), day('5'), day('6'), day('7')];
    expect(todayIndex(week)).toBe(2);
    expect(todayIndex([day('1', 0), day('2'), day('3')])).toBe(0);
  });

  it('describes what the points came from', () => {
    expect(dayBreakdown(day('1', 17, 1, 1, 1))).toBe('1 organization joined · 1 message · 1 peer connected');
    expect(dayBreakdown(day('1', 6, 0, 3, 0))).toBe('0 organizations joined · 3 messages · 0 peers connected');
  });
});
