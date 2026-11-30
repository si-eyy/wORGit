import { AvatarPicker } from '@/components/avatar-picker';
import { PlaceholderScreen } from '@/components/placeholder';

export default function ProfileScreen() {
  return (
    <PlaceholderScreen
      title="My Profile"
      subtitle="Student ID and email cannot be changed."
      screenId="ST-08 My Profile"
      slice="3B">
      <AvatarPicker />
    </PlaceholderScreen>
  );
}
