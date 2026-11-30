import { router } from 'expo-router';
import { useWindowDimensions, View } from 'react-native';

import type { AchievementView, EngagementReport, EventRole } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { Grid } from '@/components/grid';
import { Icon3D } from '@/components/icon';
import { Screen } from '@/components/screen';
import { StatTile } from '@/components/stat-tile';
import { Banner, EmptyState, Panel, Pill, Skeleton, Txt } from '@/components/ui';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { shortDate } from '@/lib/format';
import { certificateHref } from '@/nav/routes';
import { colors, createStyles, pastel, radius, space } from '@/theme/tokens';

const ROLE: Record<EventRole, string> = { ORGANIZER: 'Organizer', ATTENDEE: 'Attendee' };

/** ST-06 My Engagement Report: 1. statistics, 2. achievements, 3. events joined, 4. certificates. */
export default function ReportScreen() {
  const { session } = useSession();
  const s = useScale();
  const { width } = useWindowDimensions();
  const phone = useBreakpoint() === 'phone';
  const { data, error, loading, reload } = useLoad<EngagementReport>('/api/student/report', { inline: true });
  const subtitle = data ? `${data.fullName} · ${data.studentId}` : session?.displayName;

  if (loading && !data) {
    return (
      <Screen title="My Engagement Report" subtitle={subtitle}>
        <Skeleton height={180} />
        <Skeleton height={120} />
        <Skeleton height={200} />
      </Screen>
    );
  }
  if (!data) {
    return (
      <Screen title="My Engagement Report" subtitle={subtitle}>
        {error ? <Banner text="Statistics are unavailable. Try again." onRetry={reload} /> : null}
      </Screen>
    );
  }

  const { stats } = data;
  const rate = stats.participationRate === undefined || stats.participationRate === null ? '-' : `${stats.participationRate}%`;
  const tiles = [
    { tone: 'pink' as const, icon: 'organizations' as const, value: stats.organizations, label: 'Orgs' },
    { tone: 'cream' as const, icon: 'chats' as const, value: stats.messages, label: 'Messages' },
    { tone: 'mint' as const, icon: 'peers' as const, value: stats.peers, label: 'Peers' },
    { tone: 'lavender' as const, icon: 'engagementScore' as const, value: stats.score, label: 'Score' },
    { tone: 'sky' as const, icon: 'eventsAttended' as const, value: rate, label: 'Participation' },
  ];
  // five side by side need a wide screen; three per row on laptops and tablets; one per row below 720 px
  const rows = width < 720;
  const columns = width >= 1280 ? 5 : 3;

  return (
    <Screen title="My Engagement Report" subtitle={subtitle}>
      {!!error && <Banner text="Statistics are unavailable. Try again." onRetry={reload} />}

      <Panel title="1. Personal Statistic Summary">
        {rows ? (
          <View style={{ gap: s(space.sm) }}>
            {tiles.map((t) => (
              <StatTile key={t.label} {...t} row />
            ))}
          </View>
        ) : (
          <Grid columns={columns} gap={s(space.md)}>
            {tiles.map((t) => (
              <StatTile key={t.label} {...t} small />
            ))}
          </Grid>
        )}
        <Txt v="small">Score = orgs x 10 + messages x 2 + peers x 5</Txt>
      </Panel>

      <Panel title="2. Achievements">
        <View style={[styles.wrap, { gap: s(space.md) }]}>
          {data.achievements.map((a) => (
            <Badge key={a.title} a={a} />
          ))}
        </View>
      </Panel>

      <Panel title="3. Events joined">
        {data.events.length === 0 ? (
          <EmptyState text="No events yet. Participation shows as a dash." />
        ) : phone ? (
          <View style={{ gap: s(space.md) }}>
            {data.events.map((e) => (
              <View key={e.eventId} style={[styles.card, { padding: s(14), borderRadius: s(radius.item), gap: s(6) }]}>
                <Txt v="h3">{e.title}</Txt>
                <Txt v="small">{e.organizationName} · {shortDate(e.eventDate)}</Txt>
                <View style={[styles.wrap, { gap: s(space.sm) }]}>
                  <Pill label={ROLE[e.role]} tone="info" />
                  <Pill label={e.attended ? 'Attended: Yes' : 'Attended: No'} tone={e.attended ? 'good' : 'bad'} />
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View>
            <View style={[styles.tr, styles.line, { paddingVertical: s(8) }]}>
              <Txt v="tiny" style={styles.c3}>Event</Txt>
              <Txt v="tiny" style={styles.c3}>Organization</Txt>
              <Txt v="tiny" style={styles.c15}>Date</Txt>
              <Txt v="tiny" style={styles.c2}>Role</Txt>
              <Txt v="tiny" style={styles.c15}>Attended</Txt>
            </View>
            {data.events.map((e, i) => (
              <View
                key={e.eventId}
                accessible
                accessibilityLabel={`${e.title}, ${e.organizationName}, ${shortDate(e.eventDate)}, ${ROLE[e.role]}, attended ${e.attended ? 'yes' : 'no'}`}
                style={[styles.tr, { paddingVertical: s(12) }, i < data.events.length - 1 && styles.line]}>
                <Txt v="body" style={styles.c3}>{e.title}</Txt>
                <Txt v="body" style={styles.c3}>{e.organizationName}</Txt>
                <Txt v="body" style={styles.c15}>{shortDate(e.eventDate)}</Txt>
                <View style={styles.c2}><Pill label={ROLE[e.role]} tone="info" /></View>
                <View style={styles.c15}><Pill label={e.attended ? 'Yes' : 'No'} tone={e.attended ? 'good' : 'bad'} /></View>
              </View>
            ))}
          </View>
        )}
      </Panel>

      <Panel title="4. Certificates">
        {data.certificates.length === 0 ? (
          <EmptyState text="No certificates yet. They are issued after events you attend." />
        ) : phone ? (
          <View style={{ gap: s(space.md) }}>
            {data.certificates.map((c) => (
              <View key={c.certificateId} style={[styles.card, styles.certRow, { padding: s(14), borderRadius: s(radius.item), gap: s(12) }]}>
                <Icon3D name="certificates" size={s(44)} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt v="h3">{c.eventTitle}</Txt>
                  <Txt v="small">{c.type} · {c.certificateId} · {shortDate(c.dateIssued)}</Txt>
                </View>
                <Button label="View" variant="outline" onPress={() => router.push(certificateHref(c.certificateId))} />
              </View>
            ))}
          </View>
        ) : (
          <View>
            <View style={[styles.tr, styles.line, { paddingVertical: s(8) }]}>
              <Txt v="tiny" style={styles.c2}>ID</Txt>
              <Txt v="tiny" style={styles.c3}>Event</Txt>
              <Txt v="tiny" style={styles.c2}>Type</Txt>
              <Txt v="tiny" style={styles.c15}>Issued</Txt>
              <View style={styles.c15} />
            </View>
            {data.certificates.map((c, i) => (
              <View key={c.certificateId} style={[styles.tr, { paddingVertical: s(10) }, i < data.certificates.length - 1 && styles.line]}>
                <Txt v="body" style={styles.c2}>{c.certificateId}</Txt>
                <Txt v="body" style={styles.c3}>{c.eventTitle}</Txt>
                <Txt v="body" style={styles.c2}>{c.type}</Txt>
                <Txt v="body" style={styles.c15}>{shortDate(c.dateIssued)}</Txt>
                <View style={[styles.c15, { alignItems: 'flex-end' }]}>
                  <Button
                    label="View"
                    variant="outline"
                    onPress={() => router.push(certificateHref(c.certificateId))}
                    accessibilityHint={`Opens certificate ${c.certificateId}`}
                  />
                </View>
              </View>
            ))}
          </View>
        )}
      </Panel>
    </Screen>
  );
}

/** "First Event · 12 Mar" when earned; "10 Events Attended (locked)" otherwise (p21). */
function Badge({ a }: { a: AchievementView }) {
  const s = useScale();
  const label = a.earned ? `${a.title}${a.dateEarned ? ` · ${shortDate(a.dateEarned)}` : ''}` : `${a.title} (locked)`;
  return (
    <View
      accessible
      accessibilityLabel={label}
      style={[
        styles.badge,
        { padding: s(10), paddingRight: s(16), gap: s(10), borderRadius: s(radius.pill) },
        { backgroundColor: a.earned ? pastel.cream.bg : colors.sidebar },
      ]}>
      <View style={{ opacity: a.earned ? 1 : 0.6 }}>
        <Icon3D name={a.earned ? 'achievements' : 'locked'} size={s(34)} />
      </View>
      <Txt v="label" color={a.earned ? pastel.cream.ink : colors.muted}>{label}</Txt>
    </View>
  );
}

const styles = createStyles({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  tr: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  line: { borderBottomWidth: 1, borderBottomColor: colors.line },
  c3: { flex: 3, minWidth: 0 },
  c2: { flex: 2, minWidth: 0 },
  c15: { flex: 1.5, minWidth: 0 },
  card: { backgroundColor: colors.background },
  certRow: { flexDirection: 'row', alignItems: 'center' },
  badge: { flexDirection: 'row', alignItems: 'center' },
});
