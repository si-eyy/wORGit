import { useSession } from '@/auth/session';
import { PlaceholderScreen } from '@/components/placeholder';

export default function DashboardScreen() {
  const { session } = useSession();
  const first = session?.displayName.split(' ')[0] ?? '';
  return (
    <PlaceholderScreen
      title={`Welcome back, ${first}`}
      subtitle="Here is how your campus life is going."
      screenId="ST-01 Dashboard"
      slice="3A"
    />
  );
}
