import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Design tokens. Since 29 Nov the app uses a pastel lavender palette (your reference dashboard) instead of the
 * spec's red and navy. Every text colour below meets WCAG AA (4.5:1) on the surfaces it is used on:
 * primary on white 4.7:1, primaryDeep on primarySoft 5.9:1, ink on background 12.7:1, muted on background 5.5:1,
 * danger on dangerSoft 5.0:1, each pastel's ink on its own tint 5.3:1 or more. Decorative colours (primaryBright and the pastel fills) never carry small text.
 */
export const colors = {
  /** Buttons, links, selected states. White text on it: 4.7:1. */
  primary: '#7B61D1',
  /** Hover / pressed primary. */
  primaryDeep: '#5F45B3',
  /** The active sidebar row and selected tabs: a soft lavender pill with ink text (10:1), as in the reference. */
  primaryPill: '#DCCEF5',
  /** Charts, progress bars, rings, focus glow (decorative only). */
  primaryBright: '#9B83E3',
  /** Tinted fills: active sidebar row, chips, icon circles. Text on it uses primaryDeep (5.9:1). */
  primarySoft: '#F1EAFD',
  ink: '#2E2A47',
  muted: '#665F80',
  /** Placeholders and disabled text (large or non-essential text only). */
  faint: '#8C86A3',
  /** Warm cream page, like the reference dashboard. */
  background: '#FDF5EE',
  sidebar: '#F5EEFA',
  /** Cards: a warm near-white that separates from the cream by shadow, as in the reference. */
  surface: '#FFFCFA',
  line: '#EEE3EC',
  white: '#FFFFFF',
  danger: '#B8304C',
  dangerSoft: '#FDE8EE',
  overlay: 'rgba(46, 42, 71, 0.40)',
} as const;

/** Pastel pairs for stat cards and status pills: bg is the tint, ink is readable text on it (>= 4.5:1). */
export type PastelName = 'lavender' | 'pink' | 'mint' | 'cream' | 'sky';

export const pastel: Record<PastelName, { bg: string; ink: string; accent: string }> = {
  lavender: { bg: '#F3ECFC', ink: '#5F45B3', accent: '#9B83E3' },
  pink: { bg: '#FEF0F0', ink: '#A8335C', accent: '#F08FB0' },
  mint: { bg: '#EEF8F0', ink: '#22704A', accent: '#6CCB97' },
  cream: { bg: '#FFF5E5', ink: '#8A5012', accent: '#F2B85B' },
  sky: { bg: '#EEF5FD', ink: '#2A6198', accent: '#7DB4EA' },
};

/** The order pastel containers take in a row of cards (stat cards, features, steps). */
export const pastelCycle: PastelName[] = ['lavender', 'pink', 'mint', 'cream'];


export const radius = {
  panel: 28, // sidebar, bottom bar, big panels
  card: 22,
  item: 16,
  pill: 999,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

/**
 * Soft "clay" depth (CSS box-shadow syntax; React Native 0.76+ and react-native-web both support boxShadow,
 * inset included). Lavender-tinted, never grey. sm: resting cards, md: raised panels, lg: hover and featured,
 * clay: cards that should look pillowy (white inner highlight on top, faint inner shade at the bottom).
 */
export const shadow = {
  sm: '0px 1px 2px rgba(76, 58, 140, 0.06), 0px 8px 20px rgba(76, 58, 140, 0.08)',
  md: '0px 2px 6px rgba(76, 58, 140, 0.07), 0px 16px 34px rgba(76, 58, 140, 0.12)',
  lg: '0px 4px 10px rgba(76, 58, 140, 0.08), 0px 26px 50px rgba(76, 58, 140, 0.18)',
  clay:
    'inset 0px 2px 0px rgba(255, 255, 255, 0.85), inset 0px -3px 8px rgba(115, 87, 201, 0.08), ' +
    '0px 2px 6px rgba(76, 58, 140, 0.06), 0px 14px 30px rgba(76, 58, 140, 0.11)',
  primary: '0px 8px 20px rgba(123, 97, 209, 0.28)',
  /** Pastel cards: white rim like the reference, plus the clay depth. */
  pastelCard:
    'inset 0px 0px 0px 1.5px rgba(255, 255, 255, 0.9), inset 0px 2px 0px rgba(255, 255, 255, 0.9), ' +
    '0px 2px 6px rgba(76, 58, 140, 0.05), 0px 14px 30px rgba(76, 58, 140, 0.09)',
  header: '0px 4px 18px rgba(76, 58, 140, 0.08)',
} as const;

/** Motion: short, calm, and skipped entirely when the system asks for reduced motion. */
export const motion = {
  enter: 520,
  quick: 180,
  stagger: 90,
  distance: 18,
} as const;

/** Breakpoints (spec section 10, ASSUMED there): phone < 640, tablet 640-1023, desktop >= 1024. */
export const breakpoints = { tablet: 640, desktop: 1024 } as const;

/** Website container: the same max width and side padding everywhere, so every section lines up. */
export const site = {
  maxWidth: 1200,
  gutter: { phone: 20, tablet: 32, desktop: 48 },
  headerHeight: 72,
  /** Below this width the header links fold into a menu button. */
  headerCollapse: 880,
} as const;

export const layout = {
  sidebarExpanded: 248,
  sidebarMinimized: 92,
  outerMargin: 16,
  touchTarget: 44,
  inputFontSize: 16,
  iconSize: 24,
  iconStroke: 1.8,
  bottomBarHeight: 64,
  maxContentWidth: 1200,
} as const;

// ------------------------------------------------------------------ font

/**
 * Nunito, one file per weight (loaded in app/_layout.tsx). A custom font only gets the right weight when the
 * family itself is that weight, so styles use font(weight) instead of fontWeight. createStyles does this for
 * every style that sets fontWeight or fontSize.
 */
export const fontFamily = {
  400: 'Nunito_400Regular',
  500: 'Nunito_500Medium',
  600: 'Nunito_600SemiBold',
  700: 'Nunito_700Bold',
  800: 'Nunito_800ExtraBold',
} as const;

type Weight = keyof typeof fontFamily;

function toWeight(w: TextStyle['fontWeight']): Weight {
  const n = w === 'bold' ? 700 : w === 'normal' || w === undefined ? 400 : Number(w);
  if (n >= 800) return 800;
  if (n >= 700) return 700;
  if (n >= 600) return 600;
  if (n >= 500) return 500;
  return 400;
}

/** { fontFamily } for a weight; fontWeight is reset so browsers do not bold an already bold file. */
export function font(weight: TextStyle['fontWeight'] = '400'): TextStyle {
  return { fontFamily: fontFamily[toWeight(weight)], fontWeight: 'normal' };
}

type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

/** StyleSheet.create, plus Nunito in the right weight for every text style (one with fontSize or fontWeight). */
export function createStyles<T extends NamedStyles<T>>(styles: T): T {
  const out = {} as Record<string, unknown>;
  for (const key of Object.keys(styles)) {
    const s = styles[key as keyof T] as TextStyle;
    out[key] = s && (s.fontSize !== undefined || s.fontWeight !== undefined) && !s.fontFamily
      ? { ...s, ...font(s.fontWeight) }
      : s;
  }
  return StyleSheet.create(out as T);
}

export const type = {
  title: { fontSize: 28, ...font('800'), color: colors.ink },
  heading: { fontSize: 20, ...font('700'), color: colors.ink },
  body: { fontSize: 15, ...font('400'), color: colors.ink },
  small: { fontSize: 14, ...font('400'), color: colors.muted },
  label: { fontSize: 14, ...font('700'), color: colors.ink },
} as const;
