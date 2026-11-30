import { router, useLocalSearchParams, type Href } from 'expo-router';
import { DatabaseZap } from 'lucide-react-native';

import { useSession } from '@/auth/session';
import { homeFor } from '@/auth/session-core';
import { SysPage } from '@/components/sys-page';

/** SYS-03 (p10, spec section 4): DATA_STORE, SERVICE_ERROR or an unreachable server. Try again reopens the same screen. */
export default function ServiceError() {
  const { session } = useSession();
  const { retry } = useLocalSearchParams<{ retry?: string }>();
  const again = () => {
    const target = retry && retry.startsWith('/') && retry !== '/service-error' ? retry : session ? homeFor(session.role) : '/';
    router.replace(target as Href);
  };
  return (
    <SysPage
      icon={DatabaseZap}
      title="We couldn’t reach the database"
      text="It may be paused. Try again in a moment."
      actions={[{ label: 'Try again', onPress: again }]}
    />
  );
}
