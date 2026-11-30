import { useWindowDimensions } from 'react-native';

/**
 * How much bigger the signed-in app draws on large screens: 1 up to 1280 px wide (phones, tablets and small
 * laptops stay as designed), then growing evenly to 1.15 at 1920 px (full HD laptops and monitors) and
 * 1.3 at 2560 px and wider. Fonts, icons, avatars, spacing and the sidebar all use it, so a big screen is
 * filled instead of showing a small app in the middle.
 */
export function uiScale(width: number): number {
  if (width <= 1280) return 1;
  return Math.min(1.3, 1 + ((width - 1280) * 0.15) / 640);
}

/** Returns s(n): n scaled for this window and rounded to whole pixels. */
export function useScale() {
  const { width } = useWindowDimensions();
  const k = uiScale(width);
  return (n: number) => Math.round(n * k);
}
