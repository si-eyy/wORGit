import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import type { EventListRow, StaffOrgRow } from '@/api/types';
import { Button } from '@/components/button';
import { DataTable } from '@/components/data-table';
import { OrgPicker } from '@/components/org-picker';
import { Screen } from '@/components/screen';
import { Banner, EmptyState, Panel, Skeleton } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { shortDate } from '@/lib/format';
import { eventHref, eventNewHref } from '@/nav/routes';
import { createStyles, space } from '@/theme/tokens';

/**
 * AD-09 Events (p33): Title / Organization / Date / People / Certificates / Open, and "Create event".
 * System Administrator: every organization; Facilitator: their own (Advisers have no Events page).
 */
export default function EventsAdminScreen() {
  const params = useLocalSearchParams<{ org?: string; deleted?: string }>();
  const s = useScale();
  const orgs = useLoad<StaffOrgRow[]>('/api/admin/organizations');
  const orgList = orgs.data ?? [];
  const org = params.org ?? '';
  const list = useLoad<EventListRow[]>(`/api/admin/events${org ? `?orgId=${encodeURIComponent(org)}` : ''}`);
  const rows = list.data ?? [];

  return (
    <Screen title="Events" subtitle="Create and manage events.">
      {!!params.deleted && <Banner tone="info" text={`${params.deleted} was deleted.`} onClose={() => router.setParams({ deleted: undefined })} />}
      <View style={[styles.toolbar, { gap: s(space.md) }]}>
        <View style={styles.grow}>
          {orgList.length > 1 && (
            <OrgPicker
              organizations={orgList.map((o) => ({ orgId: o.orgId, name: o.name }))}
              value={org}
              allowAll
              onChange={(v) => router.setParams({ org: v || undefined })}
            />
          )}
        </View>
        <Button label="Create event" onPress={() => router.push(eventNewHref(org || undefined))} />
      </View>
      <Panel style={{ paddingVertical: s(12) }}>
        {list.loading && !list.data ? (
          <Skeleton height={160} />
        ) : rows.length === 0 ? (
          <EmptyState text="No events yet. Create your first event." action={{ label: 'Create event', onPress: () => router.push(eventNewHref(org || undefined)) }} />
        ) : (
          <DataTable
            rows={rows}
            rowKey={(e) => e.eventId}
            actionsFlex={1}
            rowLabel={(e) => `${e.title}, ${e.organizationName}, ${shortDate(e.eventDate)}, ${e.people} people, ${e.certificates} certificates`}
            columns={[
              { key: 'title', label: 'Title', flex: 2.6, title: true, render: (e) => e.title },
              { key: 'org', label: 'Organization', flex: 2.4, render: (e) => e.organizationName },
              { key: 'date', label: 'Date', flex: 1.1, render: (e) => shortDate(e.eventDate) },
              { key: 'people', label: 'People', flex: 1, render: (e) => String(e.people) },
              { key: 'certificates', label: 'Certificates', flex: 1.3, render: (e) => String(e.certificates) },
            ]}
            actions={(e) => (
              <Button size="small" label="Open" variant="outline" onPress={() => router.push(eventHref(e.eventId))} accessibilityHint={`Opens ${e.title}`} />
            )}
          />
        )}
      </Panel>
    </Screen>
  );
}

const styles = createStyles({
  toolbar: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  grow: { flex: 1, minWidth: 240 },
});
