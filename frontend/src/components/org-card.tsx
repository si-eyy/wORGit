import { Image, Pressable, View } from 'react-native';

import type { CardState, OrgCard } from '@/api/types';
import { useScale } from '@/hooks/use-scale';
import { initials, members, pickIndex } from '@/lib/format';
import { colors, createStyles, pastel, pastelCycle, radius, shadow, space } from '@/theme/tokens';

import { Button } from './button';
import { transition, useHover } from './hover';
import { useReducedMotion } from './motion';
import { Pill, Txt } from './ui';

/**
 * The cover area of an organization: its cover photo, else a pastel tile with its initials (ST-02 spec:
 * "initials tile if none"). The pastel is picked from the organization id, so it stays the same.
 */
export function OrgArt({
  orgId, name, coverPhotoUrl, height, rounded, showInitials = true,
}: {
  /** false on ST-03, where the logo below already shows them. */
  showInitials?: boolean;
  orgId: string;
  name: string;
  coverPhotoUrl?: string;
  height: number;
  rounded: number;
}) {
  const s = useScale();
  const tone = pastel[pastelCycle[pickIndex(orgId, pastelCycle.length)]];
  if (coverPhotoUrl) {
    return (
      <Image
        source={{ uri: coverPhotoUrl }}
        accessibilityIgnoresInvertColors
        style={{ height, borderRadius: rounded, backgroundColor: tone.bg, width: '100%' }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View style={[styles.art, { height, borderRadius: rounded, backgroundColor: tone.bg }]}>
      {showInitials && (
        <Txt v="number" color={tone.ink} style={{ fontSize: s(30), lineHeight: s(36), letterSpacing: 1 }}>
          {initials(name)}
        </Txt>
      )}
    </View>
  );
}

/** The round logo, or initials when there is none. */
export function OrgLogo({ orgId, name, logoUrl, size }: { orgId: string; name: string; logoUrl?: string; size: number }) {
  const tone = pastel[pastelCycle[pickIndex(orgId, pastelCycle.length)]];
  return (
    <View style={[styles.logo, { width: size, height: size, borderRadius: size / 2, backgroundColor: tone.bg }]}>
      {logoUrl ? (
        <Image source={{ uri: logoUrl }} accessibilityIgnoresInvertColors style={{ width: size, height: size }} resizeMode="cover" />
      ) : (
        <Txt v="h3" color={tone.ink} style={{ fontSize: size * 0.34, lineHeight: size * 0.42 }}>
          {initials(name)}
        </Txt>
      )}
    </View>
  );
}

/**
 * One ST-02 card: art, name, category, members, and its state (Joined | Approval required + Apply | Join |
 * Pending). The whole card opens ST-03; the button inside only joins or applies.
 */
export function OrganizationCard({
  org, onOpen, onAction, busy,
}: {
  org: OrgCard;
  onOpen: () => void;
  onAction: (action: 'join' | 'apply') => void;
  busy: boolean;
}) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${org.name}, ${org.category}, ${members(org.memberCount)}, ${stateText(org.state)}`}
      onPress={onOpen}
      {...hoverProps}
      style={[
        styles.card,
        { padding: s(16), borderRadius: s(radius.card), gap: s(space.md) },
        transition(reduced),
        hovered && { boxShadow: shadow.lg },
        hovered && !reduced && styles.lifted,
      ]}>
      <OrgArt orgId={org.orgId} name={org.name} coverPhotoUrl={org.coverPhotoUrl} height={s(108)} rounded={s(radius.item)} />
      <View style={{ gap: s(6) }}>
        <Txt v="h3" numberOfLines={2}>
          {org.name}
        </Txt>
        <Pill label={org.category} tone="info" />
        <Txt v="small">{members(org.memberCount)}</Txt>
      </View>
      <View style={[styles.state, { gap: s(space.sm), marginTop: 'auto' }]}>
        {org.state === 'JOINED' && <Pill label="Joined" tone="good" />}
        {org.state === 'PENDING' && <Pill label="Pending" tone="pending" />}
        {org.state === 'APPLY' && (
          <>
            <Pill label="Approval required" tone="pending" />
            <Button label="Apply" onPress={() => onAction('apply')} busy={busy} />
          </>
        )}
        {org.state === 'JOIN' && <Button label="Join" onPress={() => onAction('join')} busy={busy} />}
      </View>
    </Pressable>
  );
}

export function stateText(state: CardState): string {
  switch (state) {
    case 'JOINED':
      return 'Joined';
    case 'PENDING':
      return 'Application pending';
    case 'APPLY':
      return 'Approval required';
    case 'JOIN':
      return 'Open to join';
  }
}

const styles = createStyles({
  art: { width: '100%', alignItems: 'center', justifyContent: 'center' },
  logo: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  card: { flex: 1, backgroundColor: colors.surface, boxShadow: shadow.clay, cursor: 'pointer' },
  lifted: { transform: [{ translateY: -4 }] },
  state: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', minHeight: 44 },
});
