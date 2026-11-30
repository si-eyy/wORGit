import { useSession } from '@/auth/session';
import { NotificationsScreen } from '@/components/notifications-view';

/** AD-13 Notifications (Facilitator and Adviser; the layout sends the System Administrator to SYS-01). */
export default function NotificationsAdminScreen() {
  const { session } = useSession();
  if (!session) return null;
  return <NotificationsScreen role={session.role} />;
}
