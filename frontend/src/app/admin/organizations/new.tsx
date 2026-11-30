import { Redirect } from 'expo-router';

import { useSession } from '@/auth/session';
import { OrgForm } from '@/components/org-form';
import { Screen } from '@/components/screen';
import { staffCan } from '@/lib/staff';

/** AD-03 "Add organization" (System Administrator only; others get SYS-01). */
export default function NewOrganizationScreen() {
  const { session } = useSession();
  if (session && !staffCan(session.role).createOrganization) return <Redirect href="/access-denied" />;
  return (
    <Screen title="Add organization" subtitle="Add or update a listing.">
      <OrgForm allFields />
    </Screen>
  );
}
