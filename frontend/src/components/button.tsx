import { ActivityIndicator, Pressable, Text, type StyleProp, type ViewStyle } from 'react-native';

import { colors, createStyles, layout, radius, shadow } from '@/theme/tokens';

import { transition, useHover } from './hover';
import { useReducedMotion } from './motion';

type Variant = 'primary' | 'outline' | 'ghost' | 'inverse';

/** Pill buttons (spec section 11), at least 44 px tall. On web they lift slightly on hover. */
export function Button({
  label, onPress, variant = 'primary', disabled = false, busy = false, style, accessibilityHint, size = 'regular',
}: {
  /** small: table row actions (40 px tall, with extra touch area around it). */
  size?: 'regular' | 'small';
  label: string;
  onPress?: () => void;
  variant?: Variant;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}) {
  const inactive = disabled || busy;
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  const lifted = hovered && !inactive;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive, busy }}
      accessibilityHint={accessibilityHint}
      disabled={inactive}
      onPress={onPress}
      hitSlop={size === 'small' ? 4 : undefined}
      {...hoverProps}
      style={({ pressed }) => [
        styles.base,
        size === 'small' && styles.small,
        styles[variant],
        transition(reduced),
        lifted && hoverStyles[variant],
        lifted && !reduced && styles.lift,
        inactive && styles.inactive,
        pressed && styles.pressed,
        style,
      ]}>
      {busy ? (
        <ActivityIndicator color={variant === 'primary' ? colors.white : colors.ink} />
      ) : (
        <Text style={[styles.label, size === 'small' && styles.smallLabel, labelStyles[variant]]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = createStyles({
  base: {
    minHeight: layout.touchTarget,
    paddingHorizontal: 22,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
  },
  primary: { backgroundColor: colors.primary },
  outline: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.primary },
  ghost: { backgroundColor: 'transparent' },
  inverse: { backgroundColor: colors.white },
  lift: { transform: [{ translateY: -2 }] },
  inactive: { opacity: 0.6 },
  pressed: { opacity: 0.85, transform: [{ translateY: 0 }] },
  label: { fontSize: 15, fontWeight: '700' },
  small: { minHeight: 40, paddingHorizontal: 16 },
  smallLabel: { fontSize: 14 },
});

const hoverStyles = createStyles({
  primary: { backgroundColor: colors.primaryDeep, boxShadow: shadow.primary },
  outline: { backgroundColor: colors.primarySoft },
  ghost: { backgroundColor: colors.primarySoft },
  inverse: { boxShadow: shadow.md },
});

const labelStyles = createStyles({
  primary: { color: colors.white },
  outline: { color: colors.primaryDeep },
  ghost: { color: colors.primaryDeep },
  inverse: { color: colors.primary },
});
