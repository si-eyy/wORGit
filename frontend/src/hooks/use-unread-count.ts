import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';

import { api } from '@/api/client';
import type { NotificationList, Role } from '@/api/types';
import { useSession } from '@/auth/session';
import { hasNotifications, notificationsPath } from '@/nav/items';

/**
 * The bell and sidebar badge count. Refreshed on every page change; a failure only hides the badge
 * (the shell never sends the user to an error page for it).
 */
export function useUnreadCount(): number {
  const { session } = useSession();
  const pathname = usePathname();
  const [result, setResult] = useState<{ role: Role; count: number } | null>(null);
  const role = session?.role;
  const enabled = !!role && hasNotifications(role);

  useEffect(() => {
    if (!role || !enabled) {
      return;
    }
    let active = true;
    api<NotificationList>('GET', notificationsPath(role))
      .then((list) => active && setResult({ role, count: list.unread }))
      .catch(() => active && setResult({ role, count: 0 }));
    return () => {
      active = false;
    };
  }, [role, enabled, pathname]);

  return enabled && result?.role === role ? result.count : 0;
}
