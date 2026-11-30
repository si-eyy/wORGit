import { router } from 'expo-router';
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { api } from '@/api/client';
import type { NotificationView, StudentDashboard } from '@/api/types';
import { useSession } from '@/auth/session';
import { Grid } from '@/components/grid';
import { transition, useHover } from '@/components/hover';
import { Icon3D, LineIcon, type Icon3DName } from '@/components/icon';
import { useCountUp, useReducedMotion } from '@/components/motion';
import { EMPTY_NOTIFICATIONS, NotificationRow } from '@/components/notifications-view';
import { Screen } from '@/components/screen';
import { Banner, EmptyState, Panel, Skeleton, TextLink, Txt } from '@/components/ui';
import { WeekChart } from '@/components/week-chart';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { refreshUnreadCount } from '@/hooks/use-unread-count';
import { dateParts, members } from '@/lib/format';
import { notificationTarget } from '@/nav/notification-target';
import { orgHref } from '@/nav/routes';
import { colors, createStyles, pastel, radius, shadow, space, type PastelName } from '@/theme/tokens';

/** ST-01 Dashboard: score and stats, this week's points, updates, quick actions, events, my organizations. */
export default function DashboardScreen() {
  const { session } = useSession();
  const s = useScale();
  const bp = useBreakpoint();
  const { data, error, loading, reload } = useLoad<StudentDashboard>('/api/student/dashboard', { inline: true });
  const first = (data?.displayName ?? session?.displayName ?? '').split(' ')[0];
  const gap = s(space.lg);
  const wide = bp !== 'phone';
  const desktop = bp === 'desktop';
  // score card beside the three tiles only when there is room for all four; otherwise it sits above them
  const { width } = useWindowDimensions();
  const topRow = width >= 1600;
  // below 720 px three tiles side by side are too narrow for "Organizations joined": one row each instead
  const stackTiles = width < 720;

  let body: ReactNode;
  if (loading && !data) {
    body = (
      <>
        <Skeleton height={170} />
        <Skeleton height={260} />
        <Skeleton height={200} />
      </>
    );
  } else if (!data) {
    body = error ? <Banner text="Statistics are unavailable. Try again." onRetry={reload} /> : null;
  } else {
    const { stats } = data;
    const scoreCard = <ScoreCard score={stats.score} rate={stats.participationRate} />;
    const tiles: { tone: PastelName; icon: Icon3DName; value: number; label: string }[] = [
      { tone: 'pink', icon: 'organizations', value: stats.organizations, label: 'Organizations joined' },
      { tone: 'mint', icon: 'peers', value: stats.peers, label: 'Peers connected' },
      { tone: 'cream', icon: 'chats', value: stats.messages, label: 'Messages sent' },
    ];
    const tileRow = (
      <View style={[stackTiles ? { gap: s(space.sm) } : styles.row, { gap: s(desktop ? space.lg : space.md) }, topRow && { flex: 3 }]}>
        {tiles.map((t) => (
          <StatTile key={t.label} {...t} compact={stackTiles} />
        ))}
      </View>
    );
    const week = (
      <Panel
        title="Your week"
        action={<Txt v="label" color={pastel.lavender.ink}>{data.weekPoints} {data.weekPoints === 1 ? 'point' : 'points'} so far</Txt>}
        style={desktop && { flex: 2 }}>
        <Txt v="small" style={{ marginTop: -s(10) }}>Engagement points per day, Monday to Sunday.</Txt>
        <WeekChart week={data.week} />
      </Panel>
    );
    const updates = <UpdatesPanel data={data} onChanged={reload} style={desktop ? { flex: 1 } : undefined} />;
    const quick = <QuickActions fill={wide} />;
    const events = <EventsPanel data={data} fill={wide} />;
    const mine = <MyOrganizations data={data} />;

    body = (
      <>
        {error ? <Banner text="Statistics are unavailable. Try again." onRetry={reload} /> : null}
        {topRow ? (
          <View style={[styles.row, { gap }]}>
            <View style={{ flex: 2 }}>{scoreCard}</View>
            {tileRow}
          </View>
        ) : (
          <>
            {scoreCard}
            {tileRow}
          </>
        )}
        {desktop ? (
          <View style={[styles.row, { gap, alignItems: 'stretch' }]}>
            {week}
            {updates}
          </View>
        ) : (
          <>
            {week}
            {updates}
          </>
        )}
        {wide ? (
          <View style={[styles.row, { gap, alignItems: 'stretch' }]}>
            <View style={{ flex: 1 }}>{quick}</View>
            <View style={{ flex: 1 }}>{events}</View>
          </View>
        ) : (
          <>
            {quick}
            {events}
          </>
        )}
        {mine}
      </>
    );
  }

  return (
    <Screen title={`Welcome back, ${first}`} subtitle="Here is how your campus life is going.">
      {body}
    </Screen>
  );
}

/** Engagement score with the participation rate as a ring ("-" when there are no events yet). */
function ScoreCard({ score, rate }: { score: number; rate?: number }) {
  const s = useScale();
  const phone = useBreakpoint() === 'phone';
  const { width } = useWindowDimensions();
  const shown = useCountUp(score, true);
  const size = phone ? s(88) : s(118);
  const stroke = s(12);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = rate === undefined || rate === null ? null : Math.max(0, Math.min(100, rate));
  return (
    <Panel tone="lavender" style={{ justifyContent: 'center', flexGrow: 1, paddingVertical: s(18) }}>
      <View style={[styles.score, phone && styles.scoreWrap, { gap: s(phone ? space.md : space.xl) }]}>
        <View
          accessible
          accessibilityLabel={pct === null ? 'Participation rate: no events yet' : `Participation rate ${pct} percent`}
          style={{ width: size, height: size }}>
          <Svg width={size} height={size}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.white} strokeWidth={stroke} fill="none" />
            {pct !== null && pct > 0 && (
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={colors.primary}
                strokeWidth={stroke}
                fill="none"
                strokeLinecap="round"
                strokeDasharray={`${(pct / 100) * c} ${c}`}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            )}
          </Svg>
          <View style={styles.ringLabel}>
            <Txt v="h2" style={{ fontSize: s(phone ? 20 : 24), lineHeight: s(phone ? 26 : 30) }}>{pct === null ? '-' : `${pct}%`}</Txt>
          </View>
        </View>
        <View style={{ flex: 1, minWidth: phone ? s(110) : 0, gap: s(2) }}>
          <Txt v="label" color={pastel.lavender.ink}>Engagement score</Txt>
          <Txt v="number" style={{ fontSize: s(phone ? 38 : 44), lineHeight: s(phone ? 44 : 52), fontVariant: ['tabular-nums'] }}>{shown}</Txt>
          <Txt v="small">Participation rate</Txt>
        </View>
        {(!phone || width >= 360) && <Icon3D name="engagementScore" size={phone ? s(60) : s(108)} />}
      </View>
    </Panel>
  );
}

/** Number and label on the left, the 3D icon on the right; both centred vertically. */
function StatTile({ tone, icon, value, label, compact }: { tone: PastelName; icon: Icon3DName; value: number; label: string; compact: boolean }) {
  const s = useScale();
  const shown = useCountUp(value, true);
  const number = String(shown).padStart(2, '0');
  // tablet tiles are narrow: a smaller icon keeps "Organizations" on one line
  const tablet = useBreakpoint() === 'tablet';
  if (compact) {
    // phone: one full-width row per number, so labels are never cut mid-word
    return (
      <View
        accessible
        accessibilityLabel={`${label}: ${value}`}
        style={[styles.tileRow, { backgroundColor: pastel[tone].bg, padding: s(12), paddingHorizontal: s(16), borderRadius: s(radius.item), gap: s(14) }]}>
        <View style={{ flex: 1 }}>
          <Txt v="number" style={{ fontSize: s(30), lineHeight: s(36), fontVariant: ['tabular-nums'] }}>{number}</Txt>
          <Txt v="label" color={pastel[tone].ink}>{label}</Txt>
        </View>
        <Icon3D name={icon} size={s(58)} />
      </View>
    );
  }
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[styles.tile, { backgroundColor: pastel[tone].bg, padding: s(tablet ? 14 : 18), borderRadius: s(radius.card), gap: s(10) }]}>
      <View style={{ flex: 1, minWidth: 0, gap: s(4) }}>
        <Txt v="number" style={{ fontSize: s(tablet ? 36 : 42), lineHeight: s(tablet ? 42 : 48), fontVariant: ['tabular-nums'] }}>{number}</Txt>
        <Txt v="label" color={pastel[tone].ink} style={tablet && { fontSize: s(13), lineHeight: s(18) }}>{label}</Txt>
      </View>
      <Icon3D name={icon} size={s(tablet ? 48 : 68)} />
    </View>
  );
}

/** "Updates": the latest 3 notifications, the next badge's progress, View all -> ST-09. */
function UpdatesPanel({ data, onChanged, style }: { data: StudentDashboard; onChanged: () => void; style?: object }) {
  const s = useScale();
  async function open(n: NotificationView) {
    try {
      if (!n.read) {
        await api('POST', `/api/student/notifications/${n.notificationId}/read`);
        refreshUnreadCount();
      }
      const target = notificationTarget('STUDENT', n.type);
      if (target) router.push(target.href as never);
      else onChanged();
    } catch {
      router.push('/notifications'); // ST-09 shows the error with Try again
    }
  }
  const badge = data.nextBadge;
  return (
    <Panel title="Updates" action={<TextLink label="View all" onPress={() => router.push('/notifications')} />} style={style}>
      {data.updates.length === 0 ? (
        <EmptyState text={EMPTY_NOTIFICATIONS} />
      ) : (
        <View style={{ gap: s(2), marginHorizontal: -s(8) }}>
          {data.updates.map((n) => (
            <NotificationRow key={n.notificationId} item={n} role="STUDENT" compact onPress={() => open(n)} />
          ))}
        </View>
      )}
      {badge && (
        <View style={[styles.badge, { padding: s(14), borderRadius: s(radius.item), gap: s(10) }]}>
          <View style={[styles.row, { gap: s(12), alignItems: 'center' }]}>
            <Icon3D name="achievements" size={s(36)} />
            <View style={{ flex: 1 }}>
              <Txt v="label">Next badge: {badge.title}</Txt>
              <Txt v="small" style={{ fontSize: s(13) }}>{badge.progress}</Txt>
            </View>
          </View>
          <View
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel={`Next badge progress: ${badge.progress}`}
            accessibilityValue={{ min: 0, max: badge.threshold, now: Math.min(badge.attended, badge.threshold) }}
            style={[styles.track, { height: s(8) }]}>
            <View style={[styles.fill, { width: `${Math.min(100, (badge.attended / Math.max(1, badge.threshold)) * 100)}%` }]} />
          </View>
        </View>
      )}
    </Panel>
  );
}

const QUICK: { icon: Icon3DName; title: string; text: string; href: string }[] = [
  { icon: 'organizations', title: 'Find organizations', text: 'Browse and join', href: '/organizations' },
  { icon: 'peers', title: 'Find peers', text: 'See your top matches', href: '/peers' },
  { icon: 'chats', title: 'Open the Lobby', text: 'Say hello', href: '/chats?room=lobby' },
];

function QuickActions({ fill }: { fill: boolean }) {
  const s = useScale();
  return (
    <Panel title="Quick actions" style={fill && { flex: 1 }}>
      <View style={{ gap: s(space.sm) }}>
        {QUICK.map((q) => (
          <QuickAction key={q.title} {...q} />
        ))}
      </View>
    </Panel>
  );
}

function QuickAction({ icon, title, text, href }: { icon: Icon3DName; title: string; text: string; href: string }) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${title}. ${text}`}
      onPress={() => router.push(href as never)}
      {...hoverProps}
      style={[
        styles.quick,
        { padding: s(12), gap: s(14), borderRadius: s(radius.item) },
        transition(reduced),
        hovered && styles.quickHover,
      ]}>
      <Icon3D name={icon} size={s(42)} />
      <View style={{ flex: 1 }}>
        <Txt v="h3">{title}</Txt>
        <Txt v="small" style={{ fontSize: s(13) }}>{text}</Txt>
      </View>
      <LineIcon icon={ChevronRight} color={colors.muted} size={s(20)} />
    </Pressable>
  );
}

function EventsPanel({ data, fill }: { data: StudentDashboard; fill: boolean }) {
  const s = useScale();
  return (
    <Panel title="Upcoming events" tone="sky" style={fill && { flex: 1 }}>
      {data.upcomingEvents.length === 0 ? (
        <EmptyState text="No upcoming events." />
      ) : (
        <View style={{ gap: s(space.md) }}>
          {data.upcomingEvents.map((e) => {
            const d = dateParts(e.eventDate);
            return (
              <Pressable
                key={e.eventId}
                accessibilityRole="link"
                accessibilityLabel={`${e.title}, ${e.organizationName}, ${d.day} ${d.month}`}
                onPress={() => router.push(orgHref(e.orgId))}
                style={[styles.row, { gap: s(14), alignItems: 'center' }]}>
                <View style={[styles.dateTile, { width: s(52), height: s(52), borderRadius: s(14) }]}>
                  <Txt v="h3" style={{ fontSize: s(18), lineHeight: s(20) }}>{d.day}</Txt>
                  <Txt v="tiny" color={pastel.sky.ink}>{d.month}</Txt>
                </View>
                <View style={{ flex: 1 }}>
                  <Txt v="label">{e.title}</Txt>
                  <Txt v="small" style={{ fontSize: s(13) }}>{e.organizationName}</Txt>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </Panel>
  );
}

function MyOrganizations({ data }: { data: StudentDashboard }) {
  const s = useScale();
  const bp = useBreakpoint();
  const columns = bp === 'desktop' ? 3 : bp === 'tablet' ? 2 : 1;
  return (
    <View style={{ gap: s(space.md) }}>
      <Txt v="h3" accessibilityRole="header">My organizations</Txt>
      {data.myOrganizations.length === 0 ? (
        <Panel>
          <EmptyState text="You haven't joined any yet." action={{ label: 'Browse organizations', onPress: () => router.push('/organizations') }} />
        </Panel>
      ) : (
        <Grid columns={columns} gap={s(space.lg)}>
          {data.myOrganizations.map((o, i) => (
            <OrgTile key={o.orgId} name={o.name} count={o.memberCount} index={i} onPress={() => router.push(orgHref(o.orgId))} />
          ))}
        </Grid>
      )}
    </View>
  );
}

function OrgTile({ name, count, index, onPress }: { name: string; count: number; index: number; onPress: () => void }) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  const tones: PastelName[] = ['lavender', 'pink', 'mint', 'cream', 'sky'];
  const tone = pastel[tones[index % tones.length]];
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${name}, ${members(count)}`}
      onPress={onPress}
      {...hoverProps}
      style={[
        styles.orgTile,
        { flex: 1, padding: s(18), borderRadius: s(radius.card), gap: s(12) },
        transition(reduced),
        hovered && { boxShadow: shadow.lg },
        hovered && !reduced && { transform: [{ translateY: -3 }] },
      ]}>
      <View style={[styles.orgDot, { width: s(12), height: s(12), backgroundColor: tone.accent }]} />
      <Txt v="h3" style={{ flex: 1 }} numberOfLines={2}>{name}</Txt>
      <Txt v="small">{members(count)}</Txt>
    </Pressable>
  );
}

const styles = createStyles({
  row: { flexDirection: 'row' },
  score: { flexDirection: 'row', alignItems: 'center' },
  scoreWrap: { flexWrap: 'wrap' },
  ringLabel: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  tile: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', boxShadow: shadow.pastelCard },
  tileRow: { flexDirection: 'row', alignItems: 'center', boxShadow: shadow.pastelCard },
  badge: { backgroundColor: pastel.cream.bg },
  track: { backgroundColor: colors.white, borderRadius: radius.pill, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: pastel.cream.accent, borderRadius: radius.pill },
  quick: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background, cursor: 'pointer' },
  quickHover: { backgroundColor: colors.primarySoft },
  dateTile: { backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  orgTile: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, boxShadow: shadow.clay, cursor: 'pointer' },
  orgDot: { borderRadius: radius.pill },
});
