import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { NotificationList, NotificationType, NotificationView, Role } from '@/api/types';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { refreshUnreadCount } from '@/hooks/use-unread-count';
import { relativeTime } from '@/lib/format';
import { notificationTarget } from '@/nav/notification-target';
import { notificationsPath } from '@/nav/items';
import { colors, createStyles, radius, space } from '@/theme/tokens';

import { Button } from './button';
import { transition, useHover } from './hover';
import { Icon3D, type Icon3DName } from './icon';
import { useReducedMotion } from './motion';
import { Screen } from './screen';
import { Banner, Chip, ChipRow, EmptyState, Panel, Skeleton, Txt } from './ui';

export const EMPTY_NOTIFICATIONS = "No notifications yet. You'll see updates here.";
const DATA_STORE = 'We could not reach the database. Try again.';

const art: Record<NotificationType, Icon3DName> = {
  PEER_CONNECTION: 'peers',
  APPLICATION: 'applications',
  ACHIEVEMENT: 'achievements',
  AVATAR: 'profile',
  MEMBERSHIP: 'organizations',
};

/** ST-09 (students) and AD-13 (Facilitator, Adviser): All / Unread, tap to mark read and open, Mark all as read. */
export function NotificationsScreen({ role }: { role: Role }) {
  const s = useScale();
  const phone = useBreakpoint() === 'phone';
  const path = notificationsPath(role);
  const { data, error, loading, reload } = useLoad<NotificationList>(path, { inline: true });
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAll, setBusyAll] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;
  const shown = filter === 'unread' ? items.filter((n) => !n.read) : items;

  function failed(e: unknown) {
    setActionError(isOutage(e) ? DATA_STORE : e instanceof ApiError ? e.message : DATA_STORE);
  }

  async function open(n: NotificationView) {
    setActionError(null);
    setOpeningId(n.notificationId);
    try {
      if (!n.read) {
        await api('POST', `${path}/${n.notificationId}/read`);
        refreshUnreadCount();
      }
      const target = notificationTarget(role, n.type);
      if (target) {
        router.push(target.href as never);
      } else {
        reload();
      }
    } catch (e) {
      if (e instanceof ApiError && e.code === 'NOT_FOUND') {
        reload();
      } else {
        failed(e);
      }
    } finally {
      setOpeningId(null);
    }
  }

  /** "Mark all as read" calls markRead for every unread item (spec section 6). */
  async function markAll() {
    setActionError(null);
    setBusyAll(true);
    try {
      for (const n of items.filter((i) => !i.read)) {
        await api('POST', `${path}/${n.notificationId}/read`);
      }
    } catch (e) {
      failed(e);
    } finally {
      setBusyAll(false);
      refreshUnreadCount();
      reload();
    }
  }

  const markAllButton = (
    <Button label="Mark all as read" variant="outline" onPress={markAll} busy={busyAll} disabled={unread === 0 || !!error} />
  );

  return (
    <Screen title="Notifications" subtitle="Your latest updates.">
      <View style={[styles.toolbar, phone && styles.toolbarPhone, { gap: s(space.md) }]}>
        <ChipRow label="Filter notifications">
          <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
          <Chip label={`Unread (${unread})`} selected={filter === 'unread'} onPress={() => setFilter('unread')} />
        </ChipRow>
        {markAllButton}
      </View>

      {!!actionError && <Banner text={actionError} onClose={() => setActionError(null)} />}
      {!!error && <Banner text={DATA_STORE} onRetry={reload} />}

      {loading && !data ? (
        <View style={{ gap: s(space.md) }}>
          <Skeleton height={84} />
          <Skeleton height={84} />
          <Skeleton height={84} />
        </View>
      ) : !error || data ? (
        <Panel style={{ paddingVertical: s(10), paddingHorizontal: s(10), gap: 0 }}>
          {shown.length === 0 ? (
            <EmptyState text={filter === 'unread' && items.length > 0 ? 'No unread notifications.' : EMPTY_NOTIFICATIONS} />
          ) : (
            shown.map((n, i) => (
              <NotificationRow
                key={n.notificationId}
                item={n}
                role={role}
                last={i === shown.length - 1}
                busy={openingId === n.notificationId}
                onPress={() => open(n)}
              />
            ))
          )}
        </Panel>
      ) : null}
    </Screen>
  );
}

/** One row: 3D type icon, message (bold while unread), hint and relative time, unread dot. */
export function NotificationRow({
  item, role, onPress, last = true, busy = false, compact = false,
}: {
  item: NotificationView;
  role: Role;
  onPress: () => void;
  last?: boolean;
  busy?: boolean;
  /** Dashboard "Updates": smaller icon, no hint line. */
  compact?: boolean;
}) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  const target = notificationTarget(role, item.type);
  const when = relativeTime(item.createdAt);
  const meta = compact || !target ? when : `${target.hint} · ${when}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.read ? '' : 'Unread. '}${item.message}. ${meta}`}
      accessibilityState={{ busy }}
      onPress={onPress}
      disabled={busy}
      {...hoverProps}
      style={[
        styles.row,
        { padding: s(compact ? 8 : 14), gap: s(compact ? 12 : 16), borderRadius: s(radius.item) },
        !last && !compact && styles.rowLine,
        transition(reduced),
        hovered && styles.rowHover,
        busy && styles.rowBusy,
      ]}>
      <View style={[styles.iconTile, { width: s(compact ? 42 : 52), height: s(compact ? 42 : 52), borderRadius: s(14) }]}>
        <Icon3D name={art[item.type]} size={s(compact ? 32 : 40)} />
      </View>
      <View style={styles.rowText}>
        <Txt v={compact ? 'label' : 'body'} weight={item.read ? '600' : '800'} numberOfLines={compact ? 2 : undefined}>
          {item.message}
        </Txt>
        <Txt v="small" style={{ fontSize: s(13) }}>
          {meta}
        </Txt>
      </View>
      {!item.read && <View accessible={false} style={[styles.dot, { width: s(10), height: s(10) }]} />}
    </Pressable>
  );
}

const styles = createStyles({
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' },
  toolbarPhone: { flexDirection: 'column', alignItems: 'flex-start' },
  row: { flexDirection: 'row', alignItems: 'center', cursor: 'pointer' },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.line, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  rowHover: { backgroundColor: colors.primarySoft },
  rowBusy: { opacity: 0.6 },
  iconTile: { backgroundColor: colors.sidebar, alignItems: 'center', justifyContent: 'center' },
  rowText: { flex: 1, minWidth: 0, gap: 2 },
  dot: { borderRadius: radius.pill, backgroundColor: colors.primary },
});
