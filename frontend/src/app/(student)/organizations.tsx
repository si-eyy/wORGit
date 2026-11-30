import { router, useLocalSearchParams } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { CATEGORIES, type ApplicationStatus, type MyApplication, type OrgCard } from '@/api/types';
import { Grid } from '@/components/grid';
import { LineIcon } from '@/components/icon';
import { OrganizationCard, OrgLogo } from '@/components/org-card';
import { Screen } from '@/components/screen';
import { Banner, Chip, ChipRow, EmptyState, Panel, Pill, Skeleton, Txt, type PillTone } from '@/components/ui';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useLoad } from '@/hooks/use-load';
import { useMembershipActions } from '@/hooks/use-membership-actions';
import { useScale } from '@/hooks/use-scale';
import { shortDate } from '@/lib/format';
import { colors, createStyles, layout, radius, shadow, space } from '@/theme/tokens';

type Tab = 'browse' | 'mine' | 'applications';

const TABS: { key: Tab; label: string }[] = [
  { key: 'browse', label: 'Browse' },
  { key: 'mine', label: 'My organizations' },
  { key: 'applications', label: 'My applications' },
];

/** ST-02 Organizations: Browse / My organizations / My applications in every state (spec section 0). */
export default function OrganizationsScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab: Tab = params.tab === 'mine' || params.tab === 'applications' ? params.tab : 'browse';
  const s = useScale();

  return (
    <Screen title="Organizations" subtitle={tab === 'applications' ? 'My applications' : 'Find a community that fits you.'}>
      <ChipRow label="Organization views">
        {TABS.map((t) => (
          <Chip key={t.key} label={t.label} selected={tab === t.key} onPress={() => router.setParams({ tab: t.key === 'browse' ? undefined : t.key })} />
        ))}
      </ChipRow>
      <View style={{ gap: s(space.lg) }}>
        {tab === 'browse' && <BrowseTab />}
        {tab === 'mine' && <MineTab />}
        {tab === 'applications' && <ApplicationsTab />}
      </View>
    </Screen>
  );
}

function useColumns(): number {
  const bp = useBreakpoint();
  return bp === 'desktop' ? 3 : bp === 'tablet' ? 2 : 1;
}

function BrowseTab() {
  const s = useScale();
  const columns = useColumns();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string | null>(null);

  // wait for a short pause in typing before asking the server
  useEffect(() => {
    const t = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  const query = new URLSearchParams();
  if (search) query.set('search', search);
  if (category) query.set('category', category);
  const qs = query.toString();
  const orgs = useLoad<OrgCard[]>(`/api/student/organizations${qs ? `?${qs}` : ''}`);
  const apps = useLoad<MyApplication[]>('/api/student/applications');
  const actions = useMembershipActions(() => {
    orgs.reload();
    apps.reload();
  });
  const pending = (apps.data ?? []).filter((a) => a.status === 'PENDING');
  const filtered = !!search || !!category;

  return (
    <>
      <SearchBox value={text} onChange={setText} />
      <ChipRow label="Categories">
        <Chip label="All" selected={category === null} onPress={() => setCategory(null)} />
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
        ))}
      </ChipRow>
      {!!actions.error && <Banner text={actions.error} onClose={actions.clear} />}
      {!!actions.notice && <Banner tone="info" text={actions.notice} onClose={actions.clear} />}
      {orgs.loading && !orgs.data ? (
        <CardSkeletons columns={columns} />
      ) : (orgs.data ?? []).length === 0 ? (
        <Panel>
          <EmptyState
            text={filtered ? 'No organizations match your search.' : 'No organizations yet.'}
            action={filtered ? { label: 'Clear filters', onPress: () => { setText(''); setSearch(''); setCategory(null); } } : undefined}
          />
        </Panel>
      ) : (
        <Grid columns={columns} gap={s(space.lg)}>
          {(orgs.data ?? []).map((org) => (
            <OrganizationCard
              key={org.orgId}
              org={org}
              busy={actions.busy?.orgId === org.orgId}
              onOpen={() => router.push({ pathname: '/organizations/[orgId]', params: { orgId: org.orgId } })}
              onAction={(action) => actions.run(org.orgId, org.name, action)}
            />
          ))}
        </Grid>
      )}
      {pending.map((a) => (
        <Pressable
          key={a.applicationId}
          accessibilityRole="link"
          onPress={() => router.push({ pathname: '/organizations/[orgId]', params: { orgId: a.orgId } })}
          style={[styles.appRow, { padding: s(16), gap: s(14), borderRadius: s(radius.card) }]}>
          <OrgLogo orgId={a.orgId} name={a.organizationName} size={s(44)} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt v="h3">My application: {a.organizationName}</Txt>
            <Txt v="small">Submitted, waiting for the facilitator</Txt>
          </View>
          <Pill label="Pending" tone="pending" />
        </Pressable>
      ))}
    </>
  );
}

function MineTab() {
  const s = useScale();
  const columns = useColumns();
  const orgs = useLoad<OrgCard[]>('/api/student/organizations/mine');
  if (orgs.loading && !orgs.data) return <CardSkeletons columns={columns} />;
  if ((orgs.data ?? []).length === 0) {
    return (
      <Panel>
        <EmptyState text="You haven't joined any yet." action={{ label: 'Browse organizations', onPress: () => router.setParams({ tab: undefined }) }} />
      </Panel>
    );
  }
  return (
    <Grid columns={columns} gap={s(space.lg)}>
      {(orgs.data ?? []).map((org) => (
        <OrganizationCard key={org.orgId} org={org} busy={false} onOpen={() => router.push({ pathname: '/organizations/[orgId]', params: { orgId: org.orgId } })} onAction={() => {}} />
      ))}
    </Grid>
  );
}

const statusLook: Record<ApplicationStatus, { label: string; tone: PillTone }> = {
  PENDING: { label: 'Pending', tone: 'pending' },
  APPROVED: { label: 'Approved', tone: 'good' },
  REJECTED: { label: 'Rejected', tone: 'bad' },
};

/** The applications table; stacked cards on phone (spec section 10). */
function ApplicationsTab() {
  const s = useScale();
  const phone = useBreakpoint() === 'phone';
  const apps = useLoad<MyApplication[]>('/api/student/applications');
  if (apps.loading && !apps.data) return <Skeleton height={180} />;
  const items = apps.data ?? [];
  if (items.length === 0) {
    return (
      <Panel>
        <EmptyState text="You haven't applied to any organization yet." action={{ label: 'Browse organizations', onPress: () => router.setParams({ tab: undefined }) }} />
      </Panel>
    );
  }
  if (phone) {
    return (
      <View style={{ gap: s(space.md) }}>
        {items.map((a) => (
          <Pressable key={a.applicationId} accessibilityRole="link" onPress={() => router.push({ pathname: '/organizations/[orgId]', params: { orgId: a.orgId } })}>
            <Panel style={{ gap: s(6) }}>
              <Txt v="h3">{a.organizationName}</Txt>
              <View style={styles.phoneRow}>
                <Txt v="small">Applied {shortDate(a.dateApplied)}</Txt>
                <Pill {...statusLook[a.status]} />
              </View>
            </Panel>
          </Pressable>
        ))}
      </View>
    );
  }
  return (
    <Panel style={{ paddingVertical: s(10) }}>
      <View accessibilityRole="none" style={[styles.tr, styles.th, { paddingVertical: s(12) }]}>
        <Txt v="tiny" style={styles.colName}>Organization</Txt>
        <Txt v="tiny" style={styles.colDate}>Applied</Txt>
        <Txt v="tiny" style={styles.colStatus}>Status</Txt>
      </View>
      {items.map((a, i) => (
        <Pressable
          key={a.applicationId}
          accessibilityRole="link"
          accessibilityLabel={`${a.organizationName}, applied ${shortDate(a.dateApplied)}, ${statusLook[a.status].label}`}
          onPress={() => router.push({ pathname: '/organizations/[orgId]', params: { orgId: a.orgId } })}
          style={({ hovered }) => [styles.tr, { paddingVertical: s(14) }, i < items.length - 1 && styles.trLine, hovered && styles.trHover]}>
          <Txt v="body" style={styles.colName}>{a.organizationName}</Txt>
          <Txt v="body" style={styles.colDate}>{shortDate(a.dateApplied)}</Txt>
          <View style={styles.colStatus}>
            <Pill {...statusLook[a.status]} />
          </View>
        </Pressable>
      ))}
    </Panel>
  );
}

function SearchBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const s = useScale();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.search, { minHeight: s(52), paddingHorizontal: s(18), gap: s(10) }, focused && styles.searchFocus]}>
      <LineIcon icon={Search} color={colors.muted} size={s(20)} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder="Search organizations"
        placeholderTextColor={colors.faint}
        accessibilityLabel="Search organizations"
        returnKeyType="search"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.searchInput, { fontSize: Math.max(layout.inputFontSize, s(16)) }]}
      />
      {!!value && (
        <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} onPress={() => onChange('')}>
          <LineIcon icon={X} color={colors.muted} size={s(18)} />
        </Pressable>
      )}
    </View>
  );
}

function CardSkeletons({ columns }: { columns: number }) {
  const s = useScale();
  return (
    <Grid columns={columns} gap={s(space.lg)}>
      {Array.from({ length: columns }, (_, i) => (
        <Skeleton key={i} height={250} />
      ))}
    </Grid>
  );
}

const styles = createStyles({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    boxShadow: shadow.sm,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  searchFocus: { borderColor: colors.primary, boxShadow: '0px 0px 0px 4px rgba(115, 87, 201, 0.14)' },
  searchInput: { flex: 1, minWidth: 0, color: colors.ink, paddingVertical: 12, outlineStyle: 'none' } as object,
  appRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, boxShadow: shadow.clay, cursor: 'pointer' },
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md, gap: space.md, borderRadius: radius.item / 2 },
  th: { borderBottomWidth: 1, borderBottomColor: colors.line, borderRadius: 0 },
  trLine: { borderBottomWidth: 1, borderBottomColor: colors.line, borderRadius: 0 },
  trHover: { backgroundColor: colors.primarySoft, cursor: 'pointer' },
  colName: { flex: 3, minWidth: 0 },
  colDate: { flex: 1.4 },
  colStatus: { flex: 1.4 },
  phoneRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
});
