import { Slot } from 'expo-router';

import { AppShell } from '@/components/app-shell';

/** ST-01 to ST-09 inside the student frame. */
export default function StudentLayout() {
  return (
    <AppShell>
      <Slot />
    </AppShell>
  );
}
