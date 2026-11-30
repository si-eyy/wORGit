import type { Role } from '@/api/types';

export type IconName =
  | 'grid' | 'house' | 'people' | 'chat' | 'bell' | 'person' | 'chart' | 'logout' | 'personSearch'
  | 'clipboard' | 'wallet' | 'calendar' | 'moderation';

export interface NavItem {
  key: string;
  label: string;
  /** Short label for the phone bottom bar (e.g. "Peers"). */
  shortLabel?: string;
  href: string;
  icon: IconName;
  /** Shows the unread notification count. */
  badge?: boolean;
}

const student: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', href: '/dashboard', icon: 'grid' },
  { key: 'organizations', label: 'Organizations', href: '/organizations', icon: 'house' },
  { key: 'peers', label: 'Peer Matching', shortLabel: 'Peers', href: '/peers', icon: 'people' },
  { key: 'chats', label: 'Chats', href: '/chats', icon: 'chat' },
  { key: 'notifications', label: 'Notifications', href: '/notifications', icon: 'bell', badge: true },
  { key: 'profile', label: 'My Profile', href: '/profile', icon: 'person' },
  { key: 'report', label: 'My Engagement Report', href: '/report', icon: 'chart' },
];

const admin = {
  dashboard: { key: 'dashboard', label: 'Dashboard', href: '/admin/dashboard', icon: 'grid' },
  organizations: { key: 'organizations', label: 'Organizations', href: '/admin/organizations', icon: 'house' },
  summary: { key: 'student-summary', label: 'Student Summary', href: '/admin/student-summary', icon: 'personSearch' },
  applications: { key: 'applications', label: 'Applications', href: '/admin/applications', icon: 'clipboard' },
  payments: { key: 'payments', label: 'Payments', href: '/admin/payments', icon: 'wallet' },
  moderation: { key: 'chat-moderation', label: 'Chat Moderation', href: '/admin/chat-moderation', icon: 'moderation' },
  events: { key: 'events', label: 'Events', href: '/admin/events', icon: 'calendar' },
  notifications: { key: 'notifications', label: 'Notifications', href: '/admin/notifications', icon: 'bell', badge: true },
  profile: { key: 'profile', label: 'My Profile', href: '/admin/profile', icon: 'person' },
} satisfies Record<string, NavItem>;

/**
 * Navigation per role, in the spec's order (section 3). Logout is added by the shell at the end.
 * System Admin: no Notifications. Facilitator: no Student Summary, plus Notifications.
 * Adviser: no Chat Moderation and no Events.
 */
export function navItemsFor(role: Role): NavItem[] {
  switch (role) {
    case 'STUDENT':
      return student;
    case 'SYSTEM_ADMINISTRATOR':
      return [admin.dashboard, admin.organizations, admin.summary, admin.applications, admin.payments,
        admin.moderation, admin.events, admin.profile];
    case 'ORGANIZATION_FACILITATOR':
      return [admin.dashboard, admin.organizations, admin.applications, admin.payments, admin.moderation,
        admin.events, admin.notifications, admin.profile];
    case 'FACULTY_ADVISER':
      return [admin.dashboard, admin.organizations, admin.summary, admin.applications, admin.payments,
        admin.notifications, admin.profile];
  }
}

/** The phone bottom bar shows the first four items (students: Dashboard, Organizations, Peers, Chats). */
export function bottomBarItems(role: Role): NavItem[] {
  return navItemsFor(role).slice(0, 4);
}

/** True when the role's navigation contains this path (or a page under it). */
export function canOpen(role: Role, pathname: string): boolean {
  return navItemsFor(role).some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}

export function activeItem(role: Role, pathname: string): NavItem | undefined {
  return navItemsFor(role).find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}

/** The role has a Notifications tab (everyone except the System Administrator). */
export function hasNotifications(role: Role): boolean {
  return navItemsFor(role).some((item) => item.badge);
}

export function notificationsPath(role: Role): string {
  return role === 'STUDENT' ? '/api/student/notifications' : '/api/admin/notifications';
}
