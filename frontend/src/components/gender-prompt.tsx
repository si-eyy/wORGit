import { useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError, NETWORK_MESSAGE } from '@/api/errors';
import type { AvatarCatalog, Gender } from '@/api/types';
import { useSession } from '@/auth/session';
import { needsGender } from '@/auth/session-core';
import { useScale } from '@/hooks/use-scale';
import { sampleAvatar } from '@/avatars/registry';
import { colors, createStyles, layout, pastel, radius, shadow, space, type, type PastelName } from '@/theme/tokens';

import { Avatar } from './avatar';
import { Button } from './button';
import { transition, useHover } from './hover';
import { FadeIn, useReducedMotion } from './motion';

const CHOICES: { value: Gender; label: string; avatar: string | null; tone: PastelName }[] = [
  { value: 'FEMALE', label: 'Female', avatar: sampleAvatar('female'), tone: 'pink' },
  { value: 'MALE', label: 'Male', avatar: sampleAvatar('male'), tone: 'sky' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say', avatar: null, tone: 'lavender' },
];

/** Base path of the avatar calls for the signed-in role. */
export function avatarApiBase(role: string): '/api/student' | '/api/admin' {
  return role === 'STUDENT' ? '/api/student' : '/api/admin';
}

/**
 * Asked once after logging in (students, facilitators, advisers) until answered. The answer only decides which
 * avatars My Profile lists first; every avatar stays available. "Later" hides it until the next sign-in.
 */
export function GenderPrompt() {
  const { session, updateSession } = useSession();
  const [laterFor, setLaterFor] = useState<string | null>(null);
  const [saving, setSaving] = useState<Gender | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sc = useScale();

  const visible = needsGender(session) && laterFor !== session?.token;
  if (!session || !visible) {
    return null;
  }

  const choose = async (gender: Gender) => {
    setSaving(gender);
    setError(null);
    try {
      const saved = await api<AvatarCatalog>('PUT', `${avatarApiBase(session.role)}/profile/gender`, { gender });
      updateSession({ gender: saved.gender ?? gender });
    } catch (e) {
      setError(e instanceof ApiError && e.code !== 'NETWORK' ? e.message : NETWORK_MESSAGE);
    } finally {
      setSaving(null);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => setLaterFor(session.token)}>
      <View style={styles.dim}>
        <FadeIn style={[styles.cardWrap, { maxWidth: sc(480) }]}>
          <View role="dialog" aria-modal accessibilityLabel="One quick question" style={styles.card}>
            <Text accessibilityRole="header" style={type.heading}>
              One quick question
            </Text>
            <Text style={styles.text}>
              Which avatars should we show you first? You can still pick any avatar in My Profile, and change this later.
            </Text>
            <View style={styles.choices}>
              {CHOICES.map((c) => (
                <Choice
                  key={c.value}
                  label={c.label}
                  avatarId={c.avatar}
                  tone={c.tone}
                  busy={saving === c.value}
                  disabled={saving !== null}
                  onPress={() => choose(c.value)}
                />
              ))}
            </View>
            {!!error && (
              <Text role="alert" style={styles.error}>
                {error}
              </Text>
            )}
            <Button label="Later" variant="ghost" onPress={() => setLaterFor(session.token)} style={styles.later} />
          </View>
        </FadeIn>
      </View>
    </Modal>
  );
}

function Choice({
  label, avatarId, tone, busy, disabled, onPress,
}: {
  label: string;
  avatarId: string | null;
  tone: PastelName;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  const sc = useScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      {...hoverProps}
      style={({ pressed }) => [
        styles.choice,
        { backgroundColor: pastel[tone].bg },
        transition(reduced),
        (hovered || busy) && styles.choiceHover,
        hovered && !reduced && { transform: [{ translateY: -2 }] },
        pressed && { opacity: 0.85 },
        disabled && !busy && { opacity: 0.6 },
      ]}>
      <Avatar name={label} avatarId={avatarId} size={sc(56)} />
      <Text style={[styles.choiceLabel, { fontSize: sc(15) }]}>{busy ? 'Saving...' : label}</Text>
    </Pressable>
  );
}

const styles = createStyles({
  dim: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  cardWrap: { width: '100%', maxWidth: 480 },
  card: { backgroundColor: colors.surface, borderRadius: radius.panel, padding: 28, gap: space.lg, boxShadow: shadow.lg },
  text: { fontSize: 15, lineHeight: 23, color: colors.muted },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
  choice: {
    flexGrow: 1,
    flexBasis: 120,
    minHeight: layout.touchTarget,
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.lg,
    paddingHorizontal: space.md,
    borderRadius: radius.card,
    borderWidth: 2,
    borderColor: 'transparent',
    cursor: 'pointer',
  },
  choiceHover: { borderColor: colors.primary, boxShadow: shadow.md },
  choiceLabel: { fontSize: 15, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  error: { fontSize: 14, color: colors.danger },
  later: { alignSelf: 'center' },
});
