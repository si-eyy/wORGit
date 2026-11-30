import { Image, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { initials } from '@/auth/session-core';
import { avatarImages, neutralDefaultImage, placeholderTone, type PlaceholderTone } from '@/avatars/registry';
import { colors, font, layout, pastel, shadow } from '@/theme/tokens';

const tones: Record<PlaceholderTone, { bg: string; body: string; face: string }> = {
  female: { bg: pastel.pink.bg, body: pastel.pink.accent, face: '#F8D9C4' },
  male: { bg: pastel.sky.bg, body: pastel.sky.accent, face: '#F3D2BC' },
  neutral: { bg: pastel.lavender.bg, body: pastel.lavender.accent, face: '#F6DCCB' },
};

/**
 * A person's picture: their chosen avatar, the neutral default (avatarId null), or, for the System
 * Administrator (enabled false), an initials circle. White ring and a soft shadow give the clay look.
 */
export function Avatar({
  name, avatarId = null, enabled = true, size = layout.touchTarget, ring = true, shape = 'circle', style,
}: {
  name: string;
  avatarId?: string | null;
  enabled?: boolean;
  size?: number;
  ring?: boolean;
  /** square: a rounded square the picture fills (the sidebar card, like your reference). */
  shape?: 'circle' | 'square';
  style?: StyleProp<ViewStyle>;
}) {
  const frame: ViewStyle = {
    width: size,
    height: size,
    borderRadius: shape === 'square' ? Math.round(size * 0.22) : size / 2,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: ring ? Math.min(4, Math.max(2, Math.round(size / 22))) : 0,
    borderColor: colors.white,
    boxShadow: ring ? (shape === 'square' ? shadow.clay : shadow.sm) : undefined,
  };

  if (!enabled) {
    return (
      <View accessibilityLabel={name} style={[frame, { backgroundColor: colors.primary }, style]}>
        <Text style={{ color: colors.white, fontSize: size * 0.36, ...font('800') }}>{initials(name)}</Text>
      </View>
    );
  }

  const source = avatarId ? avatarImages[avatarId] : neutralDefaultImage;
  const tone = tones[placeholderTone(avatarId)];
  return (
    <View accessibilityLabel={`${name}'s avatar`} accessibilityRole="image" style={[frame, { backgroundColor: tone.bg }, style]}>
      {source ? (
        <Image source={source} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      ) : (
        <Svg width="100%" height="100%" viewBox="0 0 100 100">
          <Path d="M14 100 C16 76 32 64 50 64 C68 64 84 76 86 100 Z" fill={tone.body} />
          <Circle cx={50} cy={42} r={19} fill={tone.face} />
          <Path d="M31 41 C31 26 41 20 50 20 C60 20 69 26 69 41 C64 33 57 31 50 31 C43 31 36 33 31 41 Z" fill={tone.body} opacity={0.85} />
        </Svg>
      )}
    </View>
  );
}
