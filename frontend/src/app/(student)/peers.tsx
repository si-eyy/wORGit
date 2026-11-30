import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { Connected, PeerCard, PeerMatches } from '@/api/types';
import { Avatar } from '@/components/avatar';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { Banner, Chip, ChipRow, EmptyState, Panel, Pill, Skeleton, TextLink, Txt } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { refreshUnreadCount } from '@/hooks/use-unread-count';
import { chatHref } from '@/nav/routes';
import { colors, createStyles, space } from '@/theme/tokens';

const DATA_STORE = 'We could not reach the database. Try again.';

/** ST-04 Peer Matching: Matches (n) / Connected (n), ranked by shared interests; Connect is instant. */
export default function PeersScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const tab = params.tab === 'connected' ? 'connected' : 'matches';
  const s = useScale();
  const handle = useApiErrorHandler();
  const { data, loading, reload } = useLoad<PeerMatches>('/api/student/peers');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function connect(peer: PeerCard) {
    setError(null);
    setNotice(null);
    setBusy(peer.studentId);
    try {
      const result = await api<Connected>('POST', `/api/student/peers/${encodeURIComponent(peer.studentId)}/connect`);
      setNotice(result.message);
      refreshUnreadCount(); // the connection also arrives as your notification
    } catch (e) {
      if (isOutage(e)) setError(DATA_STORE);
      else if (!handle(e)) setError(e instanceof ApiError ? e.message : DATA_STORE);
    } finally {
      setBusy(null);
      reload();
    }
  }

  const list = (tab === 'connected' ? data?.connected : data?.matches) ?? [];

  return (
    <Screen title="Peer Matching" subtitle="Ranked by shared interests.">
      {!!error && <Banner text={error} onClose={() => setError(null)} />}
      {!!notice && <Banner tone="info" text={notice} onClose={() => setNotice(null)} />}
      {data && !data.visibleInMatching && (
        <Banner
          tone="info"
          text="You are hidden from Peer Matching, so others do not see you. You can change this in My Profile."
        />
      )}
      <ChipRow label="Peer lists">
        <Chip
          label={`Matches (${data?.matches.length ?? 0})`}
          selected={tab === 'matches'}
          onPress={() => router.setParams({ tab: undefined })}
        />
        <Chip
          label={`Connected (${data?.connected.length ?? 0})`}
          selected={tab === 'connected'}
          onPress={() => router.setParams({ tab: 'connected' })}
        />
      </ChipRow>

      {loading && !data ? (
        <View style={{ gap: s(space.md) }}>
          <Skeleton height={96} />
          <Skeleton height={96} />
          <Skeleton height={96} />
        </View>
      ) : list.length === 0 ? (
        <Panel>
          {tab === 'matches' ? (
            <View style={{ alignItems: 'center', gap: s(space.md), paddingVertical: s(12) }}>
              <Txt v="body" color={colors.muted} style={{ textAlign: 'center' }}>No matches yet. Add interests or join an organization.</Txt>
              <View style={[styles.row, { gap: s(space.lg) }]}>
                <TextLink label="Edit interests" onPress={() => router.push('/profile?section=interests')} />
                <TextLink label="Browse organizations" onPress={() => router.push('/organizations')} />
              </View>
            </View>
          ) : (
            <EmptyState text="No connections yet. Connect with a match to start chatting." action={{ label: 'See your matches', onPress: () => router.setParams({ tab: undefined }) }} />
          )}
        </Panel>
      ) : (
        <View style={{ gap: s(space.md) }}>
          {list.map((p) => (
            <PeerRow key={p.studentId} peer={p} busy={busy === p.studentId} onConnect={() => connect(p)} />
          ))}
        </View>
      )}
    </Screen>
  );
}

function PeerRow({ peer, busy, onConnect }: { peer: PeerCard; busy: boolean; onConnect: () => void }) {
  const s = useScale();
  const phone = useBreakpoint() === 'phone';
  const actions = peer.connected ? (
    <View style={[styles.row, { gap: s(space.sm) }]}>
      {!!peer.roomId && <Button label="Message" variant="outline" onPress={() => router.push(chatHref(peer.roomId!))} />}
      <Pill label="Connected" tone="good" />
    </View>
  ) : (
    <Button label="Connect" onPress={onConnect} busy={busy} />
  );
  return (
    <Panel style={{ padding: s(18) }}>
      <View style={[styles.peer, phone && styles.peerPhone, { gap: s(space.lg) }]}>
        <View style={[styles.row, { gap: s(14), flex: 1, minWidth: 0, alignItems: 'flex-start' }]}>
          <Avatar name={peer.displayName} avatarId={peer.avatarId ?? null} size={s(56)} />
          <View style={{ flex: 1, minWidth: 0, gap: s(6) }}>
            <Txt v="h3">
              {peer.displayName}
              <Txt v="small"> · {peer.sharedCount} shared</Txt>
            </Txt>
            <View style={[styles.wrap, { gap: s(6) }]}>
              {peer.sharedInterests.map((i) => (
                <Pill key={i} label={i} tone="info" />
              ))}
            </View>
          </View>
        </View>
        {actions}
      </View>
    </Panel>
  );
}

const styles = createStyles({
  row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  peer: { flexDirection: 'row', alignItems: 'center' },
  peerPhone: { flexDirection: 'column', alignItems: 'flex-start' },
});
