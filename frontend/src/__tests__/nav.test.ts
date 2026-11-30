import { bottomBarItems, canOpen, hasNotifications, navItemsFor } from '@/nav/items';

const labels = (role: Parameters<typeof navItemsFor>[0]) => navItemsFor(role).map((i) => i.label);

describe('navigation per role (spec section 3 and 10)', () => {
  it('student order', () => {
    expect(labels('STUDENT')).toEqual([
      'Dashboard', 'Organizations', 'Peer Matching', 'Chats', 'Notifications', 'My Profile', 'My Engagement Report',
    ]);
  });

  it('System Admin: no Notifications', () => {
    expect(labels('SYSTEM_ADMINISTRATOR')).toEqual([
      'Dashboard', 'Organizations', 'Student Summary', 'Applications', 'Payments', 'Chat Moderation', 'Events', 'My Profile',
    ]);
    expect(hasNotifications('SYSTEM_ADMINISTRATOR')).toBe(false);
  });

  it('Facilitator: no Student Summary, plus Notifications', () => {
    expect(labels('ORGANIZATION_FACILITATOR')).toEqual([
      'Dashboard', 'Organizations', 'Applications', 'Payments', 'Chat Moderation', 'Events', 'Notifications', 'My Profile',
    ]);
  });

  it('Adviser: no Chat Moderation, no Events', () => {
    expect(labels('FACULTY_ADVISER')).toEqual([
      'Dashboard', 'Organizations', 'Student Summary', 'Applications', 'Payments', 'Notifications', 'My Profile',
    ]);
  });

  it('phone bottom bar shows the first four items', () => {
    expect(bottomBarItems('STUDENT').map((i) => i.shortLabel ?? i.label)).toEqual(['Dashboard', 'Organizations', 'Peers', 'Chats']);
    expect(bottomBarItems('FACULTY_ADVISER')).toHaveLength(4);
  });

  it('pages outside the role menu are refused (SYS-01)', () => {
    expect(canOpen('FACULTY_ADVISER', '/admin/events')).toBe(false);
    expect(canOpen('ORGANIZATION_FACILITATOR', '/admin/student-summary')).toBe(false);
    expect(canOpen('SYSTEM_ADMINISTRATOR', '/admin/notifications')).toBe(false);
    expect(canOpen('SYSTEM_ADMINISTRATOR', '/admin/events')).toBe(true);
    expect(canOpen('SYSTEM_ADMINISTRATOR', '/admin/events/123')).toBe(true);
    expect(canOpen('SYSTEM_ADMINISTRATOR', '/admin/eventsx')).toBe(false);
  });
});
