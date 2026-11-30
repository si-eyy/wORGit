import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import type { RoomCard } from '@/api/types';
import { useHeaderActions, useShellBottomInset } from '@/components/app-shell';
import { ChatList } from '@/components/chat-list';
import { ChatRoom } from '@/components/chat-room';
import { Banner, Panel, Skeleton, Txt } from '@/components/ui';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { createStyles, layout, space } from '@/theme/tokens';

/** How often the list refreshes its previews (ASSUMED; the open room polls every 4 s). */
const LIST_REFRESH_MS = 15000;

/**
 * ST-05 Chats. Desktop and tablet: the list and the open room side by side. Phone: the list, or one room with
 * a back arrow (spec section 10). The open room is in the address (?room=), so Peer Matching and ST-03 can
 * open a room directly.
 */
export default function ChatsScreen() {
  const params = useLocalSearchParams<{ room?: string }>();
  const s = useScale();
  const bp = useBreakpoint();
  const phone = bp === 'phone';
  const actions = useHeaderActions();
  const bottom = useShellBottomInset();
  const { data: rooms, loading, error, reload } = useLoad<RoomCard[]>('/api/student/chats', { inline: true });

  useEffect(() => {
    const id = setInterval(reload, LIST_REFRESH_MS);
    return () => clearInterval(id);
  }, [reload]);

  // wide screens open the Lobby (the first room) when no room is chosen; phones show the list
  // ?room=lobby (Dashboard "Open the Lobby") opens the Lobby on phones too
  const chosen = params.room === 'lobby'
    ? rooms?.find((r) => r.type === 'LOBBY')
    : params.room ? rooms?.find((r) => r.roomId === params.room) : undefined;
  const selected = chosen ?? (phone || params.room ? undefined : rooms?.[0]);
  const select = (room: RoomCard) => router.setParams({ room: room.roomId });
  const pad = s(layout.outerMargin + space.sm);

  // a room that is not in your list (left the organization, removed connection) opens SYS-01
  const unknownRoom = !!params.room && !!rooms && !chosen;
  useEffect(() => {
    if (unknownRoom) router.replace({ pathname: '/access-denied', params: { kind: 'room' } });
  }, [unknownRoom]);

  const list = <ChatList rooms={rooms} loading={loading} selectedId={selected?.roomId} onSelect={select} bottomPad={phone ? bottom : 0} />;
  const room = selected ? (
    <ChatRoom
      room={selected}
      onBack={phone ? () => router.setParams({ room: undefined }) : undefined}
      onSent={reload}
      bottomPad={phone ? bottom - s(space.lg) : 0}
    />
  ) : loading && !rooms ? (
    <Skeleton height={400} style={{ flex: 1 }} />
  ) : (
    <Panel style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Txt v="body" style={{ textAlign: 'center' }}>Choose a chat to start.</Txt>
    </Panel>
  );

  return (
    <View style={[styles.page, { padding: pad, paddingBottom: phone && selected ? 0 : pad, gap: s(space.lg) }]}>
      {!(phone && selected) && (
        <View style={[styles.header, { gap: s(space.lg) }]}>
          <Txt v="h2" accessibilityRole="header" style={{ fontSize: s(28), lineHeight: s(36), flex: 1 }}>
            Chats
          </Txt>
          {actions}
        </View>
      )}
      {!!error && <Banner text="We could not reach the database. Try again." onRetry={reload} />}
      {phone ? (
        <View style={styles.fill}>{selected ? room : list}</View>
      ) : (
        <View style={[styles.panes, { gap: s(space.lg) }]}>
          <View style={[styles.listPane, { width: s(bp === 'tablet' ? 260 : 320) }]}>{list}</View>
          <View style={styles.fill}>{room}</View>
        </View>
      )}
    </View>
  );
}

const styles = createStyles({
  page: { flex: 1, minHeight: 0 },
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  panes: { flex: 1, minHeight: 0, flexDirection: 'row' },
  listPane: { minHeight: 0 },
  fill: { flex: 1, minHeight: 0, minWidth: 0 },
});
