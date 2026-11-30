import { router } from 'expo-router';
import { ChevronLeft, SendHorizontal } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { MessagePage, MessageView, RoomCard } from '@/api/types';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { isOutage } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { MAX_MESSAGE, mergeMessages, messageError, messageLength, messageTime, roomSubtitle, splitLocked } from '@/lib/chat';
import { colors, createStyles, layout, radius, shadow, space } from '@/theme/tokens';

import { Avatar } from './avatar';
import { Button } from './button';
import { RoomIcon } from './chat-list';
import { Icon3D } from './icon';
import { Banner, EmptyState, Skeleton, TextLink, Txt } from './ui';

/** Spec section 7: refresh by polling every 3-5 s (ASSUMED 4 s). */
export const POLL_MS = 4000;
const DATA_STORE = 'We could not reach the database. Try again.';

/** The right pane of ST-05 for one room: header, messages (polled), composer; or the locked panel. */
export function ChatRoom({
  room, onBack, onSent, bottomPad = 0,
}: {
  room: RoomCard;
  /** Phone: back to the list. */
  onBack?: () => void;
  /** The list refreshes its previews after you send. */
  onSent: () => void;
  bottomPad?: number;
}) {
  const s = useScale();
  return (
    <View style={styles.pane}>
      <View style={[styles.header, { padding: s(16), paddingHorizontal: s(20), gap: s(12) }]}>
        {onBack && (
          <Pressable accessibilityRole="button" accessibilityLabel="Back to chats" onPress={onBack} hitSlop={10} style={styles.back}>
            <ChevronLeft color={colors.ink} size={s(24)} strokeWidth={layout.iconStroke} />
          </Pressable>
        )}
        <RoomIcon room={room} size={s(42)} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt v="h3" accessibilityRole="header" numberOfLines={1}>{room.title}</Txt>
          <Txt v="small" style={{ fontSize: s(13) }}>{roomSubtitle(room.type)}</Txt>
        </View>
      </View>
      {room.locked ? (
        <LockedPanel room={room} />
      ) : (
        // key: a new room starts with a fresh conversation state
        <Conversation key={room.roomId} room={room} onSent={onSent} bottomPad={bottomPad} />
      )}
    </View>
  );
}

/** "[Interest] is locked. Add this interest to your profile to join this room." + Edit interests (p20). */
function LockedPanel({ room }: { room: RoomCard }) {
  const s = useScale();
  const text = splitLocked(room.lockedMessage, room.interest);
  return (
    <View style={[styles.locked, { gap: s(space.md), padding: s(24) }]}>
      <Icon3D name="locked" size={s(72)} />
      <Txt v="h3" style={{ textAlign: 'center' }}>{text.title}</Txt>
      <Txt v="body" color={colors.muted} style={{ textAlign: 'center' }}>{text.body}</Txt>
      <Button label="Edit interests" onPress={() => router.push('/profile?section=interests')} />
    </View>
  );
}

function Conversation({ room, onSent, bottomPad }: { room: RoomCard; onSent: () => void; bottomPad: number }) {
  const s = useScale();
  const handle = useApiErrorHandler();
  const base = `/api/student/chats/${room.roomId}/messages`;
  const [messages, setMessages] = useState<MessageView[] | null>(null);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [olderBusy, setOlderBusy] = useState(false);
  const [text, setText] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const nearBottom = useRef(true);
  const lastId = useRef<number | null>(null);

  const keep = useCallback((next: MessageView[]) => {
    lastId.current = next.length ? next[next.length - 1].id : lastId.current;
    return next;
  }, []);

  // first page
  useEffect(() => {
    let active = true;
    api<MessagePage>('GET', base)
      .then((page) => {
        if (!active) return;
        setMessages(keep(page.messages));
        setHasOlder(page.hasOlder);
        setLoadError(false);
      })
      .catch((e: unknown) => {
        if (!active) return;
        if (isOutage(e)) setLoadError(true);
        else if (!handle(e)) setLoadError(true);
      });
    return () => {
      active = false;
    };
  }, [base, attempt, handle, keep]);

  // polling for new messages
  const ready = messages !== null;
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const id = setInterval(() => {
      const after = lastId.current;
      api<MessagePage>('GET', after === null ? base : `${base}?after=${after}`)
        .then((page) => active && page.messages.length > 0 && setMessages((held) => keep(mergeMessages(held ?? [], page.messages))))
        .catch((e: unknown) => {
          if (active && !isOutage(e)) handle(e); // removed from the room, signed out: leave; outages: try again next tick
        });
    }, POLL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [base, ready, handle, keep]);

  async function loadOlder() {
    if (!messages || messages.length === 0) return;
    setOlderBusy(true);
    try {
      const page = await api<MessagePage>('GET', `${base}?before=${messages[0].id}`);
      setMessages((held) => mergeMessages(held ?? [], page.messages));
      setHasOlder(page.hasOlder);
    } catch (e) {
      if (!isOutage(e)) handle(e);
    } finally {
      setOlderBusy(false);
    }
  }

  async function send() {
    const problem = messageError(text);
    if (problem) {
      setSendError(problem);
      return;
    }
    setSendError(null);
    setSending(true);
    try {
      const saved = await api<MessageView>('POST', base, { message: text.trim() });
      nearBottom.current = true;
      setMessages((held) => keep(mergeMessages(held ?? [], [saved])));
      setText('');
      onSent();
    } catch (e) {
      if (isOutage(e)) setSendError(DATA_STORE);
      else if (!handle(e)) setSendError(e instanceof ApiError ? e.message : DATA_STORE);
    } finally {
      setSending(false);
    }
  }

  const count = messageLength(text);
  const over = count > MAX_MESSAGE;
  const placeholder = room.type === 'PEER' ? `Message ${room.title} (max 300 characters)` : 'Type a message (max 300 characters)';

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        ref={scroll}
        style={styles.flex}
        contentContainerStyle={{ padding: s(20), gap: s(14), flexGrow: 1 }}
        scrollEventThrottle={100}
        onScroll={(e) => {
          const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
          nearBottom.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 120;
        }}
        onContentSizeChange={() => {
          if (nearBottom.current) scroll.current?.scrollToEnd({ animated: false });
        }}>
        {messages === null ? (
          loadError ? (
            <Banner text={DATA_STORE} onRetry={() => setAttempt((a) => a + 1)} />
          ) : (
            <>
              <Skeleton height={54} style={{ width: '60%' }} />
              <Skeleton height={54} style={{ width: '45%', alignSelf: 'flex-end' }} />
              <Skeleton height={54} style={{ width: '55%' }} />
            </>
          )
        ) : (
          <>
            {hasOlder && (
              <View style={{ alignItems: 'center' }}>
                <TextLink label={olderBusy ? 'Loading...' : 'Load older messages'} onPress={loadOlder} />
              </View>
            )}
            {messages.length === 0 ? (
              <View style={[styles.flex, { justifyContent: 'center' }]}>
                <EmptyState text="No messages yet. Say hello." />
              </View>
            ) : (
              messages.map((m) => <Bubble key={m.id} m={m} />)
            )}
          </>
        )}
      </ScrollView>

      <View style={[styles.composer, { padding: s(14), paddingBottom: s(14) + bottomPad, gap: s(10) }]}>
        {!!sendError && <Banner text={sendError} onClose={() => setSendError(null)} />}
        <View style={[styles.composeRow, { gap: s(10) }]}>
          <View style={[styles.inputBox, over && styles.inputOver, { minHeight: s(50), paddingHorizontal: s(16) }]}>
            <TextInput
              value={text}
              onChangeText={(t) => {
                setText(t);
                if (sendError) setSendError(null);
              }}
              placeholder={placeholder}
              placeholderTextColor={colors.faint}
              accessibilityLabel={placeholder}
              returnKeyType="send"
              onSubmitEditing={send}
              submitBehavior="submit"
              editable={messages !== null}
              style={[styles.input, { fontSize: Math.max(layout.inputFontSize, s(15)) }]}
            />
            <Txt v="tiny" color={over ? colors.danger : colors.muted} accessibilityLabel={`${count} of 300 characters`}>
              {count}/300
            </Txt>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send"
            accessibilityState={{ busy: sending, disabled: messages === null }}
            disabled={sending || messages === null}
            onPress={send}
            style={({ pressed }) => [styles.send, { width: s(50), height: s(50) }, (pressed || sending) && { opacity: 0.75 }]}>
            <SendHorizontal color={colors.white} size={s(22)} strokeWidth={2} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

/** One message. The text is shown as plain text (never HTML). Yours sit on the right. */
function Bubble({ m }: { m: MessageView }) {
  const s = useScale();
  const time = messageTime(m.sentAt);
  return (
    <View
      accessible
      accessibilityLabel={`${m.mine ? 'You' : m.senderName}, ${time}: ${m.message}`}
      style={[styles.msg, m.mine && styles.msgMine, { gap: s(10) }]}>
      {!m.mine && <Avatar name={m.senderName} avatarId={m.senderAvatarId ?? null} size={s(34)} />}
      <View style={[styles.bubbleCol, m.mine && { alignItems: 'flex-end' }]}>
        <View style={[styles.meta, { gap: s(8) }]}>
          <Txt v="label" style={{ fontSize: s(13) }}>{m.mine ? 'You' : m.senderName}</Txt>
          <Txt v="tiny" style={{ fontSize: s(11.5) }}>{time}</Txt>
        </View>
        <View style={[styles.bubble, m.mine ? styles.bubbleMine : styles.bubbleOther, { paddingVertical: s(10), paddingHorizontal: s(14), borderRadius: s(18) }]}>
          <Txt v="body" color={m.mine ? colors.white : colors.ink} selectable>
            {m.message}
          </Txt>
        </View>
      </View>
    </View>
  );
}

const styles = createStyles({
  flex: { flex: 1, minHeight: 0 },
  pane: { flex: 1, minHeight: 0, backgroundColor: colors.surface, borderRadius: radius.card, boxShadow: shadow.clay, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.line },
  back: { width: 36, height: 44, alignItems: 'center', justifyContent: 'center' },
  locked: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  composer: { borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.surface },
  composeRow: { flexDirection: 'row', alignItems: 'center' },
  inputBox: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.background,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  inputOver: { borderColor: colors.danger },
  input: { flex: 1, minWidth: 0, color: colors.ink, paddingVertical: 10, outlineStyle: 'none' } as object,
  send: { borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.primary, cursor: 'pointer' },
  msg: { flexDirection: 'row', alignItems: 'flex-end', maxWidth: '86%' },
  msgMine: { alignSelf: 'flex-end' },
  bubbleCol: { flexShrink: 1, gap: 4, alignItems: 'flex-start' },
  meta: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  bubble: { maxWidth: '100%' },
  bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 6 },
  bubbleOther: { backgroundColor: colors.sidebar, borderBottomLeftRadius: 6 },
});
