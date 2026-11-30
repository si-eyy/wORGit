import { router, useLocalSearchParams } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { RemovalImpact, StaffOrgRow } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { DataTable } from '@/components/data-table';
import { IconButton } from '@/components/icon';
import { Screen } from '@/components/screen';
import { Banner, ConfirmDialog, EmptyState, Panel, Pill, Skeleton } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { peso, staffCan, staffSubtitle } from '@/lib/staff';
import { orgEditHref, orgMembersHref, orgNewHref } from '@/nav/routes';
import { colors, createStyles, layout, radius, shadow, space } from '@/theme/tokens';

const DATA_STORE = 'We could not reach the database. Try again.';

/** AD-02 Organizations: the list each role may see, with the buttons that role may use (p26, p39, p41). */
export default function OrganizationsAdminScreen() {
  const { session } = useSession();
  const params = useLocalSearchParams<{ saved?: string }>();
  const s = useScale();
  const handle = useApiErrorHandler();
  const role = session?.role ?? 'FACULTY_ADVISER';
  const can = staffCan(role);
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);
  const { data, loading, reload } = useLoad<StaffOrgRow[]>(`/api/admin/organizations${search ? `?search=${encodeURIComponent(search)}` : ''}`);

  const [removing, setRemoving] = useState<{ org: StaffOrgRow; impact: RemovalImpact | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function askRemove(org: StaffOrgRow) {
    setNotice(null);
    setError(null);
    setDialogError(null);
    setRemoving({ org, impact: null });
    try {
      const impact = await api<RemovalImpact>('GET', `/api/admin/organizations/${org.orgId}/removal-impact`);
      setRemoving({ org, impact });
    } catch (e) {
      setRemoving(null);
      if (isOutage(e)) setError(DATA_STORE);
      else if (!handle(e)) setError(e instanceof ApiError ? e.message : DATA_STORE);
    }
  }

  async function remove() {
    if (!removing) return;
    setBusy(true);
    try {
      await api('DELETE', `/api/admin/organizations/${removing.org.orgId}`);
      setNotice(`${removing.org.name} was removed.`);
      setRemoving(null);
      reload();
    } catch (e) {
      if (isOutage(e)) setDialogError(DATA_STORE);
      else if (!handle(e)) setDialogError(e instanceof ApiError ? e.message : DATA_STORE);
    } finally {
      setBusy(false);
    }
  }

  const rows = data ?? [];
  const impact = removing?.impact;
  const blocked = !!impact && impact.certificates > 0;
  const impactText = impact
    ? blocked
      ? `${removing!.org.name} has ${impact.certificates} issued certificate${impact.certificates === 1 ? '' : 's'}, which would be deleted with its events, so it cannot be removed.`
      : `This removes ${removing!.org.name} with ${n(impact.members, 'member')}, ${n(impact.events, 'event')}, ${n(impact.applications, 'application')} and ${n(impact.payments, 'payment record')}. This cannot be undone.`
    : 'Counting what would be removed...';

  return (
    <Screen title="Organizations" subtitle={staffSubtitle('organizations', role)}>
      {can.viewOnly && <Pill label="View only" tone="plain" />}
      {!!error && <Banner text={error} onClose={() => setError(null)} />}
      {!!notice && <Banner tone="info" text={notice} onClose={() => setNotice(null)} />}
      {!!params.saved && !notice && <Banner tone="info" text={`${params.saved} was saved.`} onClose={() => router.setParams({ saved: undefined })} />}
      <View style={[styles.toolbar, { gap: s(space.md) }]}>
        <View style={[styles.search, { minHeight: s(50), paddingHorizontal: s(18), gap: s(10) }]}>
          <Search color={colors.muted} size={s(18)} strokeWidth={layout.iconStroke} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Search"
            placeholderTextColor={colors.faint}
            accessibilityLabel="Search organizations"
            style={[styles.input, { fontSize: Math.max(layout.inputFontSize, s(15)) }]}
          />
          {!!text && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} onPress={() => setText('')}>
              <X color={colors.muted} size={s(16)} strokeWidth={layout.iconStroke} />
            </Pressable>
          )}
        </View>
        {can.createOrganization && <Button label="Add organization" onPress={() => router.push(orgNewHref)} />}
      </View>

      <Panel style={{ paddingVertical: s(12) }}>
        {loading && !data ? (
          <Skeleton height={160} />
        ) : rows.length === 0 ? (
          <EmptyState text={search ? 'No organizations match your search.' : "No organizations yet."} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(o) => o.orgId}
            actionsFlex={can.removeOrganization ? 2.6 : 2.2}
            corner={(o) => (o.canRemove ? <IconButton name="delete" label={`Remove ${o.name}`} onPress={() => askRemove(o)} /> : null)}
            rowLabel={(o) => `${o.name}, ${o.category}, ${o.memberCount} members, approval ${o.requiresApproval ? 'yes' : 'no'}`}
            columns={[
              { key: 'name', label: 'Name', flex: 3, title: true, render: (o) => o.name },
              { key: 'category', label: 'Category', flex: 1.8, render: (o) => o.category },
              { key: 'members', label: 'Members', flex: 1.2, render: (o) => String(o.memberCount) },
              { key: 'approval', label: 'Approval', flex: 1.2, render: (o) => <Pill label={o.requiresApproval ? 'Yes' : 'No'} tone={o.requiresApproval ? 'pending' : 'plain'} /> },
              ...(can.manageAllFields ? [{ key: 'fee', label: 'Fee', flex: 1.2, render: (o: StaffOrgRow) => peso(o.membershipFee, true) }] : []),
            ]}
            actions={(o) => (
              <>
                <Button size="small" label="Members" variant="outline" onPress={() => router.push(orgMembersHref(o.orgId))} />
                {(o.canEditAllFields || o.canEditProfile) && <Button size="small" label="Edit" variant="outline" onPress={() => router.push(orgEditHref(o.orgId))} />}
              </>
            )}
          />
        )}
      </Panel>

      <ConfirmDialog
        visible={!!removing}
        title={removing ? `Remove ${removing.org.name}?` : ''}
        message={impactText}
        confirmLabel={blocked ? 'Close' : 'Remove organization'}
        busy={busy || (!!removing && !impact)}
        error={dialogError}
        onCancel={() => setRemoving(null)}
        onConfirm={blocked ? () => setRemoving(null) : remove}
      />
    </Screen>
  );
}

function n(count: number, word: string): string {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

const styles = createStyles({
  toolbar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  search: {
    flex: 1,
    minWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    boxShadow: shadow.sm,
  },
  input: { flex: 1, minWidth: 0, color: colors.ink, paddingVertical: 10, outlineStyle: 'none' } as object,
});
