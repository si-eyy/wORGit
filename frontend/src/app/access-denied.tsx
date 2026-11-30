import { router, useLocalSearchParams } from 'expo-router';
import { Lock } from 'lucide-react-native';

import { useSession } from '@/auth/session';
import { homeFor } from '@/auth/session-core';
import { SysPage } from '@/components/sys-page';

/**
 * SYS-01. Room variant (p8, ROOM_ACCESS for organization and Direct rooms): "You can't open this room" with
 * the server's message, Browse organizations and Back to Chat. Otherwise (wrong role or out of scope) the
 * same pattern with a generic title (ASSUMED wording) and Go home.
 */
export default function AccessDenied() {
  const { session } = useSession();
  const { message, kind } = useLocalSearchParams<{ message?: string; kind?: string }>();
  const home = session ? homeFor(session.role) : '/';

  if (kind === 'room' && session?.role === 'STUDENT') {
    return (
      <SysPage
        icon={Lock}
        title="You can’t open this room"
        text={message || 'You do not have access to this.'}
        actions={[
          { label: 'Browse organizations', onPress: () => router.replace('/organizations') },
          { label: 'Back to Chat', variant: 'outline', onPress: () => router.replace('/chats') },
        ]}
      />
    );
  }
  return (
    <SysPage
      icon={Lock}
      title="You can’t open this page"
      text={message || 'You do not have access to this.'}
      actions={[{ label: 'Go home', onPress: () => router.replace(home) }]}
    />
  );
}
