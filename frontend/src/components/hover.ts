import { useState } from 'react';
import { Platform, type ViewStyle } from 'react-native';

/** Hover state for Pressable (web and pointer devices; phones never hover). */
export function useHover() {
  const [hovered, setHovered] = useState(false);
  return {
    hovered,
    hoverProps: { onHoverIn: () => setHovered(true), onHoverOut: () => setHovered(false) },
  };
}

/** CSS transition for hover effects on web. Off with reduced motion. */
export function transition(reduced: boolean, properties = 'transform, box-shadow, background-color, border-color, color'): ViewStyle | null {
  if (Platform.OS !== 'web' || reduced) {
    return null;
  }
  return {
    transitionProperty: properties,
    transitionDuration: '220ms',
    transitionTimingFunction: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  } as ViewStyle;
}
