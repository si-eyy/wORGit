import { Search, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import type { RoomCard } from '@/api/types';
import { useScale } from '@/hooks/use-scale';
import { filterRooms, roomPreview, roomSections, type ChatFilter } from '@/lib/chat';
import { initials, pickIndex, relativeTime } from '@/lib/format';
import { colors, createStyles, layout, pastel, pastelCycle, radius, shadow, space } from '@/theme/tokens';

import { Avatar } from './avatar';
import { transition, useHover } from './hover';
import { Icon3D } from './icon';
import { useReducedMotion } from './motion';
import { OrgLogo } from './org-card';
import { Chip, ChipRow, EmptyState, Skeleton, Txt } from './ui';

/** The left pane of ST-05: search, All / Direct / Rooms, and the sectioned room list. */
export function ChatList({
  rooms, loading, selectedId, onSelect, bottomPad = 0,
}: {
  rooms: RoomCard[] | undefined;
  loading: boolean;
  selectedId?: string;
  onSelect: (room: RoomCard) => void;
  bottomPad?: number;
}) {
  const s = useScale();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');
  const shown = filterRooms(rooms ?? [], filter, query);
  const sections = roomSections(shown);

  return (
    <View style={[styles.pane, { gap: s(space.md) }]}>
      <View style={[styles.search, { minHeight: s(48), paddingHorizontal: s(16), gap: s(10) }]}>
        <Search color={colors.muted} size={s(18)} strokeWidth={layout.iconStroke} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search chats"
          placeholderTextColor={colors.faint}
          accessibilityLabel="Search chats"
          style={[styles.searchInput, { fontSize: Math.max(layout.inputFontSize, s(15)) }]}
        />
        {!!query && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} onPress={() => setQuery('')}>
            <X color={colors.muted} size={s(16)} strokeWidth={layout.iconStroke} />
          </Pressable>
        )}
      </View>
      <ChipRow label="Chat filter">
        <Chip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
        <Chip label="Direct" selected={filter === 'direct'} onPress={() => setFilter('direct')} />
        <Chip label="Rooms" selected={filter === 'rooms'} onPress={() => setFilter('rooms')} />
      </ChipRow>
      <ScrollView style={styles.scroll} contentContainerStyle={{ gap: s(space.sm), paddingBottom: bottomPad + s(8), paddingHorizontal: 4 }}>
        {loading && !rooms ? (
          <>
            <Skeleton height={64} />
            <Skeleton height={64} />
            <Skeleton height={64} />
          </>
        ) : sections.length === 0 ? (
          <EmptyState
            text={
              query ? 'No chats match your search.'
                : filter === 'direct' ? 'No direct chats yet. Connect with peers in Peer Matching.'
                  : 'No chats yet.'
            }
          />
        ) : (
          sections.map((section) => (
            <View key={section.title} style={{ gap: s(space.sm) }}>
              <Txt v="tiny" accessibilityRole="header" style={{ letterSpacing: 0.8, marginTop: s(6) }}>
                {section.title}
              </Txt>
              {section.rooms.map((room) => (
                <RoomRow key={room.roomId} room={room} selected={room.roomId === selectedId} onPress={() => onSelect(room)} />
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

/** The picture of a room: Lobby art, interest initials, organization initials, the peer's avatar, or a lock. */
export function RoomIcon({ room, size }: { room: RoomCard; size: number }) {
  if (room.locked) {
    return (
      <View style={[styles.iconTile, { width: size, height: size, borderRadius: size / 2 }]}>
        <Icon3D name="locked" size={size * 0.78} />
      </View>
    );
  }
  switch (room.type) {
    case 'LOBBY':
      return (
        <View style={[styles.iconTile, { width: size, height: size, borderRadius: size / 2 }]}>
          <Icon3D name="chats" size={size * 0.8} />
        </View>
      );
    case 'PEER':
      return <Avatar name={room.title} avatarId={room.avatarId ?? null} size={size} />;
    case 'ORGANIZATION':
      return <OrgLogo orgId={room.orgId ?? room.roomId} name={room.title} size={size} />;
    case 'INTEREST': {
      const tone = pastel[pastelCycle[pickIndex(room.interest ?? room.title, pastelCycle.length)]];
      return (
        <View style={[styles.iconTile, { width: size, height: size, borderRadius: size / 2, backgroundColor: tone.bg }]}>
          <Txt v="label" color={tone.ink} style={{ fontSize: size * 0.32 }}>
            {initials(room.interest ?? room.title)}
          </Txt>
        </View>
      );
    }
  }
}

function RoomRow({ room, selected, onPress }: { room: RoomCard; selected: boolean; onPress: () => void }) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  const preview = roomPreview(room);
  const when = room.lastMessage && !room.locked ? relativeTime(room.lastMessage.sentAt) : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      aria-current={selected ? 'true' : undefined}
      accessibilityLabel={`${room.title}. ${preview}${when ? `. ${when}` : ''}`}
      onPress={onPress}
      {...hoverProps}
      style={[
        styles.row,
        { padding: s(10), paddingRight: s(12), gap: s(12), borderRadius: s(radius.item) },
        transition(reduced),
        selected ? styles.rowOn : hovered && styles.rowHover,
      ]}>
      <RoomIcon room={room} size={s(44)} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={styles.rowTop}>
          <Txt v="label" numberOfLines={1} style={{ flex: 1 }}>
            {room.title}
          </Txt>
          {!!when && (
            <Txt v="tiny" style={{ fontSize: s(11.5) }}>
              {when}
            </Txt>
          )}
        </View>
        <Txt v="small" numberOfLines={1} style={{ fontSize: s(13) }} color={room.locked ? colors.faint : colors.muted}>
          {preview}
        </Txt>
      </View>
    </Pressable>
  );
}

const styles = createStyles({
  pane: { flex: 1, minHeight: 0 },
  scroll: { flex: 1, minHeight: 0 },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.pill, boxShadow: shadow.sm },
  searchInput: { flex: 1, minWidth: 0, color: colors.ink, paddingVertical: 10, outlineStyle: 'none' } as object,
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, boxShadow: shadow.sm, cursor: 'pointer' },
  rowOn: { backgroundColor: colors.primaryPill, boxShadow: 'inset 0px 1px 0px rgba(255, 255, 255, 0.7)' },
  rowHover: { backgroundColor: colors.primarySoft },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  iconTile: { backgroundColor: colors.sidebar, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
