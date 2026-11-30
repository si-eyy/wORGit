import { router } from 'expo-router';
import { CircleAlert } from 'lucide-react-native';

import { useSession } from '@/auth/session';
import { homeFor } from '@/auth/session-core';
import { SysPage } from '@/components/sys-page';

/** SYS-02 (p9): HTTP 400 INVALID_REQUEST. */
export default function InvalidRequest() {
  const { session } = useSession();
  const back = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(session ? homeFor(session.role) : '/');
    }
  };
  return (
    <SysPage
      icon={CircleAlert}
      title="That request didn’t look right"
      text="A required value was missing or malformed (HTTP 400)."
      actions={[{ label: 'Go back', onPress: back }]}
    />
  );
}
