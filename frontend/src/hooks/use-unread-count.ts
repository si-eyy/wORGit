import { usePathname } from 'expo-router';
import { useEffect, useState, useSyncExternalStore } from 'react';

import { api } from '@/api/client';
import type { NotificationList, Role } from '@/api/types';
import { useSession } from '@/auth/session';
import { hasNotifications, notificationsPath } from '@/nav/items';

let changes = 0;
const listeners = new Set<() => void>();

/** Asks the bell and sidebar badge to load the count again (after Mark as read, say). */
export function refreshUnreadCount() {
  changes += 1;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * The bell and sidebar badge count. Refreshed on every page change and on refreshUnreadCount(); a failure
 * only hides the badge (the shell never sends the user to an error page for it).
 */
export function useUnreadCount(): number {
  const { session } = useSession();
  const pathname = usePathname();
  const change = useSyncExternalStore(subscribe, () => changes, () => changes);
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
  }, [role, enabled, pathname, change]);

  return enabled && result?.role === role ? result.count : 0;
}
