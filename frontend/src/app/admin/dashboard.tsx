import { router, useLocalSearchParams } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import { Pressable, useWindowDimensions, View } from 'react-native';

import type { AdminDashboard } from '@/api/types';
import { useSession } from '@/auth/session';
import { BarList } from '@/components/bar-list';
import { Grid } from '@/components/grid';
import { transition, useHover } from '@/components/hover';
import { Icon3D, LineIcon, type Icon3DName } from '@/components/icon';
import { useReducedMotion } from '@/components/motion';
import { OrgPicker } from '@/components/org-picker';
import { Screen } from '@/components/screen';
import { StatTile } from '@/components/stat-tile';
import { Banner, EmptyState, Panel, Pill, Skeleton, Txt } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { staffCan } from '@/lib/staff';
import { colors, createStyles, radius, space, type PastelName } from '@/theme/tokens';

/**
 * AD-01 in three variants (spec section 4): System Admin = Students, Organizations, Messages, Connections,
 * Members per organization, Needs attention. Facilitator = organization selector + Members, Pending applications,
 * Unpaid fees, Events this week. Adviser = the Facilitator's tiles, read-only, no Events link (ASSUMED).
 */
export default function DashboardAdminScreen() {
  const { session } = useSession();
  const params = useLocalSearchParams<{ org?: string }>();
  const s = useScale();
  const { width } = useWindowDimensions();
  const role = session?.role ?? 'FACULTY_ADVISER';
  const can = staffCan(role);
  const path = `/api/admin/dashboard${params.org ? `?orgId=${encodeURIComponent(params.org)}` : ''}`;
  const { data, error, loading, reload } = useLoad<AdminDashboard>(path, { inline: true });
  const all = data?.scope === 'ALL';
  const rows = width < 720;
  const columns = width >= 1100 ? 4 : 2;

  let body;
  if (loading && !data) {
    body = (
      <>
        <Skeleton height={130} />
        <Skeleton height={260} />
      </>
    );
  } else if (!data) {
    body = error ? <Banner text="Statistics are unavailable. Try again." onRetry={reload} /> : null;
  } else {
    const tiles: { tone: PastelName; icon: Icon3DName; value: number; label: string }[] = all && data.totals
      ? [
        { tone: 'lavender', icon: 'studentSummary', value: data.totals.students, label: 'Students' },
        { tone: 'pink', icon: 'organizations', value: data.totals.organizations, label: 'Organizations' },
        { tone: 'cream', icon: 'chats', value: data.totals.messages, label: 'Messages' },
        { tone: 'mint', icon: 'peers', value: data.totals.connections, label: 'Connections' },
      ]
      : data.tiles
        ? [
          { tone: 'lavender', icon: 'peers', value: data.tiles.members, label: 'Members' },
          { tone: 'pink', icon: 'applications', value: data.tiles.pendingApplications, label: 'Pending applications' },
          { tone: 'cream', icon: 'payments', value: data.tiles.unpaidFees, label: 'Unpaid fees' },
          { tone: 'mint', icon: 'events', value: data.tiles.eventsThisWeek, label: 'Events this week' },
        ]
        : [];
    const members = (
      <Panel title="Members per organization" style={{ flex: 2 }}>
        {data.membersPerOrganization.length === 0 ? (
          <EmptyState text="No organizations yet." />
        ) : (
          <BarList items={data.membersPerOrganization.map((o) => ({ key: o.orgId, label: o.name, value: o.members }))} />
        )}
      </Panel>
    );
    const attention = all && data.needsAttention ? (
      <Panel title="Needs attention" tone="cream" style={{ flex: 1 }}>
        <AttentionRow icon="applications" text={count(data.needsAttention.pendingApplications, 'pending application')} href="/admin/applications" />
        <AttentionRow icon="payments" text={count(data.needsAttention.unpaidFees, 'unpaid fee')} href="/admin/payments" />
        <AttentionRow icon="events" text={`${count(data.needsAttention.eventsThisWeek, 'event')} this week`} href={can.events ? '/admin/events' : undefined} />
      </Panel>
    ) : null;

    body = (
      <>
        {!!error && <Banner text="Statistics are unavailable. Try again." onRetry={reload} />}
        {!all && (data.organizations?.length ?? 0) === 0 ? (
          <Panel>
            <EmptyState text="You don't manage any organization yet. The System Administrator assigns them." />
          </Panel>
        ) : (
          <>
            {!all && (
              <OrgPicker
                organizations={data.organizations ?? []}
                value={data.selectedOrgId ?? ''}
                onChange={(orgId) => router.setParams({ org: orgId })}
              />
            )}
            {rows ? (
              <View style={{ gap: s(space.sm) }}>
                {tiles.map((t) => (
                  <StatTile key={t.label} {...t} row />
                ))}
              </View>
            ) : (
              <Grid columns={columns} gap={s(space.lg)}>
                {tiles.map((t) => (
                  <StatTile key={t.label} {...t} small={width < 1280} />
                ))}
              </Grid>
            )}
            {!all && (
              <View style={[styles.links, { gap: s(space.md) }]}>
                <QuickLink label="Applications" href="/admin/applications" />
                <QuickLink label="Payments" href="/admin/payments" />
                {can.events && <QuickLink label="Events" href="/admin/events" />}
              </View>
            )}
            {attention && width >= 1024 ? (
              <View style={[styles.row, { gap: s(space.lg), alignItems: 'stretch' }]}>
                {members}
                {attention}
              </View>
            ) : (
              <>
                {members}
                {attention}
              </>
            )}
          </>
        )}
      </>
    );
  }

  return (
    <Screen title="Dashboard" subtitle={all || role === 'SYSTEM_ADMINISTRATOR' ? 'Scope: all organizations' : 'Scope: your organizations'}>
      {can.viewOnly && <Pill label="View only" tone="plain" />}
      {body}
    </Screen>
  );
}

function count(n: number, word: string): string {
  return `${n} ${n === 1 ? word : `${word}s`}`;
}

/** A line of "Needs attention" that opens the page where it is handled. */
function AttentionRow({ icon, text, href }: { icon: Icon3DName; text: string; href?: string }) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  const content = (
    <>
      <Icon3D name={icon} size={s(36)} />
      <Txt v="body" style={{ flex: 1 }}>{text}</Txt>
      {href && <LineIcon icon={ChevronRight} color={colors.muted} size={s(18)} />}
    </>
  );
  if (!href) return <View style={[styles.attention, { padding: s(10), gap: s(12) }]}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={text}
      onPress={() => router.push(href as never)}
      {...hoverProps}
      style={[styles.attention, { padding: s(10), gap: s(12), borderRadius: s(radius.item) }, transition(reduced), hovered && styles.hover]}>
      {content}
    </Pressable>
  );
}

function QuickLink({ label, href }: { label: string; href: string }) {
  const s = useScale();
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(href as never)}
      {...hoverProps}
      style={[styles.quick, { paddingVertical: s(8), paddingHorizontal: s(14), borderRadius: s(radius.pill), gap: s(4) }, hovered && styles.hover]}>
      <Txt v="label" color={colors.primaryDeep}>{label}</Txt>
      <LineIcon icon={ChevronRight} color={colors.primaryDeep} size={s(16)} />
    </Pressable>
  );
}

const styles = createStyles({
  row: { flexDirection: 'row' },
  links: { flexDirection: 'row', flexWrap: 'wrap' },
  attention: { flexDirection: 'row', alignItems: 'center', cursor: 'pointer' },
  hover: { backgroundColor: 'rgba(255, 255, 255, 0.7)' },
  quick: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, minHeight: 40, cursor: 'pointer' },
});
