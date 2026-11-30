import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { ApplicationList, ApplicationStatus, StaffApplication, StaffOrgRow } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { DataTable } from '@/components/data-table';
import { OrgPicker } from '@/components/org-picker';
import { Screen } from '@/components/screen';
import { SummaryDialog } from '@/components/student-summary';
import { Banner, Chip, ChipRow, EmptyState, Panel, Pill, Skeleton, type PillTone } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { refreshUnreadCount } from '@/hooks/use-unread-count';
import { shortDate } from '@/lib/format';
import { staffCan, staffSubtitle } from '@/lib/staff';

const LOOK: Record<ApplicationStatus, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Pending', tone: 'pending' },
  APPROVED: { label: 'Approved', tone: 'good' },
  REJECTED: { label: 'Rejected', tone: 'bad' },
};
const EMPTY: Record<ApplicationStatus, string> = {
  PENDING: 'No pending applications.',
  APPROVED: 'No approved applications yet.',
  REJECTED: 'No rejected applications.',
};
const DATA_STORE = 'We could not reach the database. Try again.';

/**
 * AD-06 Applications (p30, p42): Pending (n) / Approved / Rejected, an organization filter, Approve / Reject
 * (System Administrator, Facilitator) and Summary. Advisers read only.
 */
export default function ApplicationsScreen() {
  const { session } = useSession();
  const params = useLocalSearchParams<{ status?: string; org?: string }>();
  const s = useScale();
  const handle = useApiErrorHandler();
  const role = session?.role ?? 'FACULTY_ADVISER';
  const can = staffCan(role);
  const status: ApplicationStatus = params.status === 'APPROVED' || params.status === 'REJECTED' ? params.status : 'PENDING';
  const org = params.org ?? '';
  const orgs = useLoad<StaffOrgRow[]>('/api/admin/organizations');
  const list = useLoad<ApplicationList>(`/api/admin/applications?status=${status}${org ? `&orgId=${encodeURIComponent(org)}` : ''}`);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [summaryFor, setSummaryFor] = useState<string | null>(null);

  async function decide(a: StaffApplication, approve: boolean) {
    setBusy(a.applicationId);
    setNotice(null);
    setError(null);
    try {
      await api('POST', `/api/admin/applications/${a.applicationId}/${approve ? 'approve' : 'reject'}`);
      setNotice(approve ? `${a.studentName} is now a member of ${a.organizationName}.` : `${a.studentName}'s application to ${a.organizationName} was rejected.`);
      refreshUnreadCount();
    } catch (e) {
      if (isOutage(e)) setError(DATA_STORE);
      else if (!handle(e)) setError(e instanceof ApiError ? e.message : DATA_STORE);
    } finally {
      setBusy(null);
      list.reload();
    }
  }

  const counts = list.data;
  const items = list.data?.items ?? [];
  const showOrgColumn = !org;

  return (
    <Screen title="Applications" subtitle={staffSubtitle('applications', role)}>
      {can.viewOnly && <Pill label="View only" tone="plain" />}
      {!!error && <Banner text={error} onClose={() => setError(null)} />}
      {!!notice && <Banner tone="info" text={notice} onClose={() => setNotice(null)} />}
      {(orgs.data?.length ?? 0) > 1 && (
        <OrgPicker
          organizations={(orgs.data ?? []).map((o) => ({ orgId: o.orgId, name: o.name }))}
          value={org}
          allowAll
          onChange={(v) => router.setParams({ org: v || undefined })}
        />
      )}
      <ChipRow label="Application status">
        {(['PENDING', 'APPROVED', 'REJECTED'] as const).map((st) => {
          const n = counts ? counts[st.toLowerCase() as 'pending' | 'approved' | 'rejected'] : undefined;
          const label = st === 'PENDING' ? `Pending${n !== undefined ? ` (${n})` : ''}` : LOOK[st].label;
          return <Chip key={st} label={label} selected={status === st} onPress={() => router.setParams({ status: st === 'PENDING' ? undefined : st })} />;
        })}
      </ChipRow>
      <Panel style={{ paddingVertical: s(12) }}>
        {list.loading && !list.data ? (
          <Skeleton height={160} />
        ) : items.length === 0 ? (
          <EmptyState text={EMPTY[status]} />
        ) : (
          <DataTable
            rows={items}
            rowKey={(a) => a.applicationId}
            actionsFlex={can.review ? 3.6 : 1.4}
            rowLabel={(a) => `${a.studentName}, ${a.studentId}, ${a.organizationName}, applied ${shortDate(a.dateApplied)}, ${LOOK[a.status].label}`}
            columns={[
              { key: 'student', label: 'Student', flex: 2.2, title: true, render: (a) => a.studentName },
              { key: 'id', label: 'ID', flex: 1.4, render: (a) => a.studentId },
              ...(showOrgColumn ? [{ key: 'org', label: 'Organization', flex: 2.4, render: (a: StaffApplication) => a.organizationName }] : []),
              { key: 'applied', label: 'Applied', flex: 1.1, render: (a) => shortDate(a.dateApplied) },
              { key: 'status', label: 'Status', flex: 1.2, render: (a) => <Pill {...LOOK[a.status]} /> },
            ]}
            actions={(a) => (
              <>
                {can.review && a.status === 'PENDING' && (
                  <>
                    <Button size="small" label="Approve" onPress={() => decide(a, true)} busy={busy === a.applicationId} />
                    <Button size="small" label="Reject" variant="outline" onPress={() => decide(a, false)} disabled={busy === a.applicationId} />
                  </>
                )}
                <Button size="small" label="Summary" variant="outline" onPress={() => setSummaryFor(a.studentId)} />
              </>
            )}
          />
        )}
      </Panel>
      <SummaryDialog studentId={summaryFor} onClose={() => setSummaryFor(null)} />
    </Screen>
  );
}
