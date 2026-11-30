import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors, font } from '@/theme/tokens';

const HEAD = '#F08FB0';

/**
 * The "cheering w" mark: a lowercase w drawn as a person with both arms raised.
 * The same drawing is exported to assets/images for the app icon, favicon and splash.
 * onRed (on a coloured fill) draws the body in white.
 */
export function LogoMark({ size = 28, onRed = false }: { size?: number; onRed?: boolean }) {
  const body = onRed ? colors.white : colors.primary;
  const hands = onRed ? colors.white : colors.primaryBright;
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" accessibilityElementsHidden importantForAccessibility="no">
      <Path
        d="M18 44 L40 96 L60 62 L80 96 L102 44"
        fill="none"
        stroke={body}
        strokeWidth={17}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={60} cy={28} r={13} fill={HEAD} />
      <Circle cx={18} cy={44} r={6.5} fill={hands} />
      <Circle cx={102} cy={44} r={6.5} fill={hands} />
    </Svg>
  );
}

/** The mark followed by "wORGit" with ORG in the primary lavender; onRed makes it all white. */
export function Logo({ onRed = false, size = 22, mark = true }: { onRed?: boolean; size?: number; mark?: boolean }) {
  const base = onRed ? colors.white : colors.ink;
  const org = onRed ? colors.white : colors.primary;
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel="wORGit"
      style={{ flexDirection: 'row', alignItems: 'center', gap: Math.round(size * 0.3) }}>
      {mark && <LogoMark size={Math.round(size * 1.45)} onRed={onRed} />}
      <Text style={{ fontSize: size, ...font('800'), color: base, letterSpacing: -0.3 }}>
        w<Text style={{ color: org }}>ORG</Text>it
      </Text>
    </View>
  );
}
