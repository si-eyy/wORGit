import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, createStyles, radius, shadow, space } from '@/theme/tokens';

import { transition, useHover } from './hover';
import { useReducedMotion } from './motion';
import { SitePage } from './site';

/**
 * White card with soft clay depth (inner highlight + lavender drop shadow). `lift` adds the hover effect (raises
 * 4 px, deeper shadow); `elevation` picks the resting shadow.
 */
export function Card({
  children, style, lift = false, elevation = 'clay',
}: {
  /** With `lift`, children may be a function of the hover state (to recolor an icon, say). */
  children: ReactNode | ((hovered: boolean) => ReactNode);
  style?: StyleProp<ViewStyle>;
  lift?: boolean;
  /** pastel: white rim + clay depth, for cards with a pastel fill. */
  elevation?: 'sm' | 'md' | 'lg' | 'clay' | 'pastel';
}) {
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  if (!lift) {
    return <View style={[styles.card, { boxShadow: shadow[elevation === 'pastel' ? 'pastelCard' : elevation] }, style]}>{typeof children === 'function' ? children(false) : children}</View>;
  }
  return (
    <Pressable
      focusable={false}
      accessible={false}
      {...hoverProps}
      style={[
        styles.card,
        { boxShadow: hovered ? shadow.lg : shadow[elevation === 'pastel' ? 'pastelCard' : elevation] },
        transition(reduced),
        hovered && !reduced && styles.lifted,
        style,
      ]}>
      {typeof children === 'function' ? children(hovered) : children}
    </Pressable>
  );
}

/** Log in, Forgot password and the SYS screens: website header, one centered card, small footer. */
export function CenteredPage({ children, maxWidth = 440, showLogIn = true }: { children: ReactNode; maxWidth?: number; showLogIn?: boolean }) {
  return (
    <SitePage compact centered showLogIn={showLogIn}>
      <Card elevation="md" style={[styles.centerCard, { maxWidth }]}>
        {children}
      </Card>
    </SitePage>
  );
}

const styles = createStyles({
  card: { backgroundColor: colors.surface, borderRadius: radius.card, padding: space.xl },
  lifted: { transform: [{ translateY: -4 }] },
  centerCard: { width: '100%', alignSelf: 'center', padding: 28, gap: space.lg },
});
