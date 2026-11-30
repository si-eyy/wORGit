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

/**
 * The logo: the cheering-w mark stands in for the "w", followed by "ORGit" (ORG in lavender), so it reads as
 * wORGit. The mark is sized so its w matches the capital letters and sits on the same baseline.
 * onRed (on a coloured fill) makes it all white. mark=false gives the plain word.
 */
export function Logo({ onRed = false, size = 22, mark = true }: { onRed?: boolean; size?: number; mark?: boolean }) {
  const base = onRed ? colors.white : colors.ink;
  const org = onRed ? colors.white : colors.primary;
  const markSize = Math.round(size * MARK_SCALE);
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel="wORGit"
      style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
      {mark && (
        <View style={{ marginBottom: -markSize * MARK_DROP + size * TEXT_DESCENT, marginRight: size * 0.03 }}>
          <LogoMark size={markSize} onRed={onRed} />
        </View>
      )}
      <Text style={{ fontSize: size, lineHeight: size * LINE, ...font('800'), color: base, letterSpacing: -0.3 }}>
        {!mark && 'w'}
        <Text style={{ color: org }}>ORG</Text>it
      </Text>
    </View>
  );
}

/** Mark size per font size, so the w is a little taller than the capitals. */
const MARK_SCALE = 1.38;
/** Part of the mark below the bottom of the w (viewBox 120: the w ends at about y 104). */
const MARK_DROP = 15 / 120;
/** Text line height and the part of the line below the baseline (Nunito). */
const LINE = 1.25;
const TEXT_DESCENT = 0.3;
