import { useSession } from '@/auth/session';
import { AvatarPicker } from '@/components/avatar-picker';
import { PlaceholderScreen } from '@/components/placeholder';

export default function ProfileAdminScreen() {
  const { session } = useSession();
  return (
    <PlaceholderScreen
      title="My Profile"
      subtitle="Role and organizations are read-only."
      screenId="AD-12 Admin profile"
      slice="4B">
      {/* facilitators and advisers choose an avatar; the System Administrator has none */}
      {session?.avatarEnabled ? <AvatarPicker /> : null}
    </PlaceholderScreen>
  );
}
