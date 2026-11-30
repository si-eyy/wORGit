import type { ReactNode } from 'react';
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';

import { breakpointFor } from '@/hooks/use-breakpoint';
import { site } from '@/theme/tokens';

/** Horizontal padding of the website container at the current width. */
export function useGutter(): number {
  const { width } = useWindowDimensions();
  return site.gutter[breakpointFor(width)];
}

/**
 * The one website container: centered, max 1200 px, same side padding at each breakpoint. Header,
 * sections and footer all use it, so their left and right edges line up exactly.
 */
export function Container({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const gutter = useGutter();
  return (
    <View style={[{ width: '100%', maxWidth: site.maxWidth + gutter * 2, alignSelf: 'center', paddingHorizontal: gutter }, style]}>
      {children}
    </View>
  );
}

/** Font size that grows smoothly from `min` at 360 px wide to `max` at 1280 px wide. */
export function useFluid() {
  const { width } = useWindowDimensions();
  return (min: number, max: number) => {
    const t = Math.min(1, Math.max(0, (width - 360) / (1280 - 360)));
    return Math.round(min + (max - min) * t);
  };
}
