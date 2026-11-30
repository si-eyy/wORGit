import { Redirect, Slot, usePathname } from 'expo-router';

import { useSession } from '@/auth/session';
import { AppShell } from '@/components/app-shell';
import { canOpen } from '@/nav/items';

/**
 * AD-01 to AD-13 inside the staff frame. A page that is not in the role's menu (for example Events for an
 * Adviser, Student Summary for a Facilitator, Notifications for the System Administrator) opens SYS-01.
 */
export default function AdminLayout() {
  const { session } = useSession();
  const pathname = usePathname();
  if (session && pathname !== '/admin' && !canOpen(session.role, pathname)) {
    return <Redirect href="/access-denied" />;
  }
  return (
    <AppShell>
      <Slot />
    </AppShell>
  );
}
