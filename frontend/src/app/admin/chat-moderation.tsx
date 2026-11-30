import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { MessagePage, MessageView, RoomCard } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { DataTable } from '@/components/data-table';
import { IconButton } from '@/components/icon';
import { Screen } from '@/components/screen';
import { SelectDialog } from '@/components/select-dialog';
import { Banner, ConfirmDialog, EmptyState, Panel, Skeleton, TextLink, Txt } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { messageTime } from '@/lib/chat';
import { roomLabel } from '@/lib/events';
import { colors, createStyles, radius, shadow, space } from '@/theme/tokens';

const DATA_STORE = 'We could not reach the database. Try again.';

/**
 * AD-08 Chat Moderation (p32, p40). System Administrator: Lobby, interest rooms and every organization room.
 * Facilitator: the rooms of their own organizations. Direct messages are never listed. Staff read and delete;
 * Delete is permanent (spec section 11) and asks first.
 */
export default function ChatModerationScreen() {
  const { session } = useSession();
  const params = useLocalSearchParams<{ room?: string }>();
  const s = useScale();
  const facilitator = session?.role === 'ORGANIZATION_FACILITATOR';
  const rooms = useLoad<RoomCard[]>('/api/admin/chats', { inline: true });
  const [picking, setPicking] = useState(false);
  const list = rooms.data ?? [];
  const room = list.find((r) => r.roomId === params.room) ?? list[0];

  const subtitle = facilitator ? 'Only your organization’s rooms are listed.' : 'Delete inappropriate messages.';
  if (rooms.error && !rooms.data) {
    return (
      <Screen title="Chat Moderation" subtitle={subtitle}>
        <Banner text={DATA_STORE} onRetry={rooms.reload} />
      </Screen>
    );
  }
  return (
    <Screen title="Chat Moderation" subtitle={subtitle}>
      {rooms.loading && !rooms.data ? (
        <Skeleton height={300} />
      ) : !room ? (
        <Panel>
          <EmptyState text="No rooms to moderate yet." />
        </Panel>
      ) : (
        <>
          <View style={[styles.bar, { paddingVertical: s(12), paddingHorizontal: s(20), borderRadius: s(radius.item), gap: s(space.md) }]}>
            <Txt v="body" style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>
              {facilitator ? 'Organization: ' : 'Room: '}
              <Txt v="label">{facilitator ? room.title : roomLabel(room)}</Txt>
            </Txt>
            {list.length > 1 && <TextLink label="Change" onPress={() => setPicking(true)} />}
          </View>
          <RoomMessages key={room.roomId} room={room} />
          <SelectDialog
            visible={picking}
            title={facilitator ? 'Choose an organization' : 'Choose a room'}
            options={list.map((r) => ({ value: r.roomId, label: facilitator ? r.title : roomLabel(r) }))}
            value={room.roomId}
            searchable={list.length > 8}
            onSelect={(v) => {
              setPicking(false);
              router.setParams({ room: v });
            }}
            onClose={() => setPicking(false)}
          />
        </>
      )}
    </Screen>
  );
}

/** Time / Sender / Message / Delete, oldest first like the room itself, with older pages on request. */
function RoomMessages({ room }: { room: RoomCard }) {
  const s = useScale();
  const handle = useApiErrorHandler();
  const page = useLoad<MessagePage>(`/api/admin/chats/${encodeURIComponent(room.roomId)}/messages`, { inline: true });
  const [older, setOlder] = useState<MessageView[]>([]);
  const [hasOlder, setHasOlder] = useState<boolean | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [deleted, setDeleted] = useState<Set<number>>(new Set());
  const [target, setTarget] = useState<MessageView | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const latest = page.data?.messages ?? [];
  const messages = [...older, ...latest.filter((m) => !older.some((o) => o.id === m.id))].filter((m) => !deleted.has(m.id));
  const moreOlder = hasOlder ?? page.data?.hasOlder ?? false;

  async function loadOlder() {
    const first = older[0] ?? latest[0];
    if (!first) return;
    setLoadingOlder(true);
    setError(null);
    try {
      const p = await api<MessagePage>('GET', `/api/admin/chats/${encodeURIComponent(room.roomId)}/messages?before=${first.id}`);
      setOlder((o) => [...p.messages, ...o]);
      setHasOlder(p.hasOlder);
    } catch (e) {
      if (isOutage(e)) setError(DATA_STORE);
      else if (!handle(e)) setError(e instanceof ApiError ? e.message : DATA_STORE);
    } finally {
      setLoadingOlder(false);
    }
  }

  async function remove() {
    if (!target) return;
    setBusy(true);
    setDialogError(null);
    try {
      await api('DELETE', `/api/admin/chats/messages/${target.id}`);
      setNotice(`Message from ${target.senderName} deleted.`);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'NOT_FOUND') {
        setNotice('That message was already deleted.');
      } else {
        if (isOutage(e)) setDialogError(DATA_STORE);
        else if (!handle(e)) setDialogError(e instanceof ApiError ? e.message : DATA_STORE);
        setBusy(false);
        return;
      }
    }
    setDeleted((d) => new Set(d).add(target.id));
    setTarget(null);
    setBusy(false);
    page.reload();
  }

  if (page.error && !page.data) return <Banner text={DATA_STORE} onRetry={page.reload} />;
  return (
    <>
      {!!notice && <Banner tone="info" text={notice} onClose={() => setNotice(null)} />}
      {!!error && <Banner text={error} onClose={() => setError(null)} />}
      <Panel style={{ paddingVertical: s(12) }}>
        {page.loading && !page.data ? (
          <Skeleton height={160} />
        ) : messages.length === 0 ? (
          <EmptyState text="No messages in this room." />
        ) : (
          <>
            {moreOlder && (
              <Button label="Show older messages" variant="ghost" size="small" onPress={loadOlder} busy={loadingOlder} style={styles.older} />
            )}
            <DataTable
              rows={messages}
              rowKey={(m) => String(m.id)}
              actionsFlex={0.7}
              rowLabel={(m) => `${messageTime(m.sentAt)}, ${m.senderName}: ${m.message}`}
              corner={(m) => <IconButton name="delete" label={`Delete message from ${m.senderName}`} onPress={() => { setDialogError(null); setTarget(m); }} />}
              columns={[
                { key: 'time', label: 'Time', flex: 1.3, render: (m) => messageTime(m.sentAt) },
                { key: 'sender', label: 'Sender', flex: 1.5, title: true, render: (m) => m.senderName },
                { key: 'message', label: 'Message', flex: 4.5, render: (m) => <Txt v="body" style={styles.message}>{m.message}</Txt> },
              ]}
            />
          </>
        )}
      </Panel>
      <ConfirmDialog
        visible={!!target}
        title="Delete this message?"
        message={`“${target?.message ?? ''}” from ${target?.senderName ?? 'this student'} is removed for everyone in ${room.title}. This cannot be undone.`}
        confirmLabel="Delete message"
        busy={busy}
        error={dialogError}
        onCancel={() => setTarget(null)}
        onConfirm={remove}
      />
    </>
  );
}

const styles = createStyles({
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, boxShadow: shadow.sm },
  older: { alignSelf: 'center' },
  message: { flexShrink: 1, wordBreak: 'break-word' } as object,
});
