import { Redirect, useLocalSearchParams } from 'expo-router';

import type { Organization } from '@/api/types';
import { useSession } from '@/auth/session';
import { OrgForm } from '@/components/org-form';
import { Screen } from '@/components/screen';
import { Skeleton } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { staffCan } from '@/lib/staff';

/** AD-03 "Edit organization": all fields for the System Administrator, profile content for a Facilitator. */
export default function EditOrganizationScreen() {
  const { orgId } = useLocalSearchParams<{ orgId: string }>();
  const { session } = useSession();
  const can = session ? staffCan(session.role) : null;
  const { data, loading } = useLoad<Organization>(orgId && can?.editProfile ? `/api/admin/organizations/${orgId}` : null);
  if (can && !can.editProfile) return <Redirect href="/access-denied" />;
  return (
    <Screen title="Edit organization" subtitle="Add or update a listing.">
      {loading && !data ? <Skeleton height={420} /> : data ? <OrgForm key={data.orgId} org={data} allFields={!!can?.manageAllFields} /> : null}
    </Screen>
  );
}
