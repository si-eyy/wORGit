import { router } from 'expo-router';
import { SearchX } from 'lucide-react-native';

import { useSession } from '@/auth/session';
import { homeFor } from '@/auth/session-core';
import { SysPage } from '@/components/sys-page';

/** SYS-04 (p11): unknown address, or HTTP 404 NOT_FOUND from the backend. */
export function NotFoundScreen() {
  const { session } = useSession();
  return (
    <SysPage
      icon={SearchX}
      title="Page not found"
      text="The page you wanted doesn’t exist."
      actions={[{ label: 'Go home', onPress: () => router.replace(session ? homeFor(session.role) : '/') }]}
    />
  );
}
