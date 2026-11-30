import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError, NETWORK_MESSAGE } from '@/api/errors';
import type { AvatarCatalog, AvatarGroup } from '@/api/types';
import { useSession } from '@/auth/session';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, pastel, radius, shadow, space, type, type PastelName } from '@/theme/tokens';

import { Avatar } from './avatar';
import { Card } from './card';
import { avatarApiBase } from './gender-prompt';
import { transition, useHover } from './hover';
import { LineIcon } from './icon';
import { FadeIn, useReducedMotion } from './motion';

const GROUP_LABEL: Record<AvatarGroup, string> = { FEMALE: 'Female', MALE: 'Male', NEUTRAL: 'Neutral' };
const GROUP_TONE: Record<AvatarGroup, PastelName> = { FEMALE: 'pink', MALE: 'sky', NEUTRAL: 'lavender' };

/**
 * "Your avatar" card of My Profile (students, facilitators, advisers). Every active avatar can be picked; the
 * group matching the gender answer is listed first (the backend orders them). "Neutral" goes back to the
 * picture everyone starts with.
 */
export function AvatarPicker() {
  const { session, updateSession } = useSession();
  const handleError = useApiErrorHandler();
  const [catalog, setCatalog] = useState<AvatarCatalog | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null | undefined>(undefined);
  const base = session ? avatarApiBase(session.role) : null;
  const sc = useScale();

  useEffect(() => {
    if (!base) {
      return;
    }
    let active = true;
    api<AvatarCatalog>('GET', `${base}/avatars`)
      .then((c) => active && setCatalog(c))
      .catch((e) => {
        if (active && !handleError(e)) {
          setFailed(e instanceof ApiError ? e.message : NETWORK_MESSAGE);
        }
      });
    return () => {
      active = false;
    };
  }, [base, handleError]);

  if (!session || !session.avatarEnabled || !base) {
    return null;
  }
  const current = catalog ? (catalog.avatarId ?? null) : session.avatarId;

  const choose = async (avatarId: string | null) => {
    if (saving !== undefined || avatarId === current) {
      return;
    }
    setSaving(avatarId);
    setFailed(null);
    try {
      const saved = await api<AvatarCatalog>('PUT', `${base}/profile/avatar`, { avatarId });
      setCatalog(saved);
      updateSession({ avatarId: saved.avatarId ?? null });
    } catch (e) {
      if (!handleError(e)) {
        setFailed(e instanceof ApiError && e.code !== 'NETWORK' ? e.message : NETWORK_MESSAGE);
      }
    } finally {
      setSaving(undefined);
    }
  };

  const groups: AvatarGroup[] = [];
  for (const a of catalog?.avatars ?? []) {
    if (!groups.includes(a.group)) groups.push(a.group);
  }

  return (
    <Card style={[styles.card, { padding: sc(24), gap: sc(space.lg), borderRadius: sc(22) }]}>
      <View style={[styles.head, { gap: sc(space.lg) }]}>
        <Avatar name={session.displayName} avatarId={current} size={sc(88)} />
        <View style={styles.headText}>
          <Text accessibilityRole="header" style={[type.heading, { fontSize: sc(20), lineHeight: sc(26) }]}>
            Your avatar
          </Text>
          <Text style={[styles.sub, { fontSize: sc(15), lineHeight: sc(22) }]}>
            Pick any avatar you like. It shows in the sidebar, on peer cards and in chat.
          </Text>
        </View>
      </View>

      {!!failed && (
        <Text role="alert" style={styles.error}>
          {failed}
        </Text>
      )}
      {!catalog && !failed && <Text style={styles.sub}>Loading avatars...</Text>}

      {catalog && (
        <FadeIn style={styles.groups}>
          <View style={styles.group}>
            <Text style={[styles.groupLabel, { fontSize: sc(13) }]}>Everyone</Text>
            <View style={[styles.grid, { gap: sc(space.md) }]}>
              <Tile label="Neutral" avatarId={null} tone="lavender" selected={current === null} busy={saving === null} onPress={() => choose(null)} />
            </View>
          </View>
          {groups.map((g) => (
            <View key={g} style={styles.group}>
              <Text style={[styles.groupLabel, { fontSize: sc(13) }]}>{GROUP_LABEL[g]}</Text>
              <View style={[styles.grid, { gap: sc(space.md) }]}>
                {catalog.avatars
                  .filter((a) => a.group === g)
                  .map((a) => (
                    <Tile
                      key={a.avatarId}
                      label={a.label}
                      avatarId={a.avatarId}
                      tone={GROUP_TONE[g]}
                      selected={current === a.avatarId}
                      busy={saving === a.avatarId}
                      onPress={() => choose(a.avatarId)}
                    />
                  ))}
              </View>
            </View>
          ))}
          {catalog.avatars.length === 0 && (
            <Text style={styles.sub}>No other avatars yet. The System Administrator adds them.</Text>
          )}
        </FadeIn>
      )}
    </Card>
  );
}

function Tile({
  label, avatarId, tone, selected, busy, onPress,
}: {
  label: string;
  avatarId: string | null;
  tone: PastelName;
  selected: boolean;
  busy: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  const sc = useScale();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, busy }}
      aria-checked={selected}
      onPress={onPress}
      {...hoverProps}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: pastel[tone].bg, width: sc(112), paddingVertical: sc(space.md), borderRadius: sc(22) },
        transition(reduced),
        hovered && !selected && styles.tileHover,
        hovered && !reduced && { transform: [{ translateY: -3 }] },
        selected && styles.tileSelected,
        pressed && { opacity: 0.85 },
      ]}>
      <Avatar name={label} avatarId={avatarId} size={sc(64)} />
      <Text numberOfLines={2} style={[styles.tileLabel, { fontSize: sc(13), lineHeight: sc(17) }, selected && { color: colors.primaryDeep }]}>
        {busy ? 'Saving...' : label}
      </Text>
      {selected && (
        <View style={styles.check}>
          <LineIcon icon={Check} color={colors.white} size={14} />
        </View>
      )}
    </Pressable>
  );
}

const styles = createStyles({
  card: { gap: space.lg },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.lg, flexWrap: 'wrap' },
  headText: { flex: 1, minWidth: 200, gap: 4 },
  sub: { fontSize: 15, lineHeight: 22, color: colors.muted },
  error: { fontSize: 14, color: colors.danger },
  groups: { gap: space.lg },
  group: { gap: space.sm },
  groupLabel: { fontSize: 13, fontWeight: '800', color: colors.muted, letterSpacing: 0.6, textTransform: 'uppercase' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  tile: {
    width: 112,
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.md,
    paddingHorizontal: space.sm,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: 'transparent',
    cursor: 'pointer',
  },
  tileHover: { boxShadow: shadow.md },
  tileSelected: { borderColor: colors.primary, boxShadow: shadow.primary },
  tileLabel: { fontSize: 13, lineHeight: 17, fontWeight: '700', color: colors.ink, maxWidth: '100%', textAlign: 'center' },
  check: {
    position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center',
  },
});
