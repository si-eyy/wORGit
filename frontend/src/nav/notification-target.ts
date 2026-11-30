import type { NotificationType, Role } from '@/api/types';

/**
 * Where a notification leads after it is marked read (spec section 6), and the hint line under its message
 * (ST-09 wireframe v2). Staff: a new or decided application opens AD-06. null = the row only marks read.
 */
export function notificationTarget(role: Role, type: NotificationType): { href: string; hint: string } | null {
  const student = role === 'STUDENT';
  switch (type) {
    case 'PEER_CONNECTION':
      return student ? { href: '/peers?tab=connected', hint: 'Now in your Peers' } : null;
    case 'APPLICATION':
      return student
        ? { href: '/organizations?tab=applications', hint: 'Open My applications' }
        : { href: '/admin/applications', hint: 'Open Applications' };
    case 'ACHIEVEMENT':
      return student ? { href: '/report', hint: 'See it in your Engagement Report' } : null;
    case 'AVATAR':
      return { href: student ? '/profile' : '/admin/profile', hint: 'Choose one in My Profile' };
    case 'MEMBERSHIP':
      return student ? { href: '/organizations?tab=mine', hint: 'Open My organizations' } : null;
    default:
      return null;
  }
}
