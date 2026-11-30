import type { ReactNode } from 'react';
import { Modal, Pressable, Text, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, font, layout, pastel, radius, shadow, space, type PastelName } from '@/theme/tokens';

import { Button } from './button';
import { Card } from './card';
import { transition, useHover } from './hover';
import { FadeIn, useReducedMotion } from './motion';

// ------------------------------------------------------------------ text

type Variant = 'h2' | 'h3' | 'body' | 'small' | 'label' | 'tiny' | 'number';

const variants: Record<Variant, { size: number; line: number; weight: TextStyle['fontWeight']; color: string }> = {
  h2: { size: 19, line: 26, weight: '800', color: colors.ink },
  h3: { size: 16, line: 22, weight: '700', color: colors.ink },
  body: { size: 15, line: 22, weight: '400', color: colors.ink },
  small: { size: 14, line: 20, weight: '400', color: colors.muted },
  label: { size: 14, line: 20, weight: '700', color: colors.ink },
  tiny: { size: 12.5, line: 17, weight: '700', color: colors.muted },
  number: { size: 34, line: 40, weight: '800', color: colors.ink },
};

/** Text in one of the app's sizes, scaled with the screen (hooks/use-scale). */
export function Txt({
  v = 'body', color, weight, style, children, ...rest
}: TextProps & { v?: Variant; color?: string; weight?: TextStyle['fontWeight']; style?: StyleProp<TextStyle>; children?: ReactNode }) {
  const s = useScale();
  const spec = variants[v];
  return (
    <Text
      {...rest}
      style={[{ fontSize: s(spec.size), lineHeight: s(spec.line), color: color ?? spec.color, ...font(weight ?? spec.weight) }, style]}>
      {children}
    </Text>
  );
}

/** An inline text button ("View all", "Clear filters"). */
export function TextLink({ label, onPress, color = colors.primaryDeep }: { label: string; onPress: () => void; color?: string }) {
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} hitSlop={10} {...hoverProps} style={styles.link}>
      <Txt v="label" color={color} style={hovered && styles.underline}>
        {label}
      </Txt>
    </Pressable>
  );
}

// ------------------------------------------------------------------ pills and chips

export type PillTone = 'good' | 'bad' | 'pending' | 'info' | 'plain';

/**
 * Status pills (spec section 11): good = Paid / Approved / Joined, bad = Unpaid / Rejected, pending = outlined
 * (Pending, Approval required), info = Member and categories, plain = neutral tags.
 */
export function Pill({ label, tone = 'plain' }: { label: string; tone?: PillTone }) {
  const s = useScale();
  const look = pillLook[tone];
  // the outer row keeps the pill its own width in a column and centred in a row
  return (
    <View style={styles.pillWrap}>
      <View style={[styles.pill, { paddingHorizontal: s(12), minHeight: s(28), backgroundColor: look.bg, borderColor: look.border }]}>
        <Txt v="tiny" color={look.ink} style={{ fontSize: s(13) }}>
          {label}
        </Txt>
      </View>
    </View>
  );
}

const pillLook: Record<PillTone, { bg: string; ink: string; border: string }> = {
  good: { bg: pastel.mint.bg, ink: pastel.mint.ink, border: pastel.mint.bg },
  bad: { bg: pastel.pink.bg, ink: pastel.pink.ink, border: pastel.pink.bg },
  pending: { bg: colors.surface, ink: colors.ink, border: colors.faint },
  info: { bg: colors.primarySoft, ink: colors.primaryDeep, border: colors.primarySoft },
  plain: { bg: colors.sidebar, ink: colors.muted, border: colors.sidebar },
};

/** A selectable filter chip or tab (Browse / My organizations, All / Unread, category chips). */
export function Chip({
  label, selected, onPress, multi = false,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** A multi-select chip (interests): read as a checkbox instead of a tab. */
  multi?: boolean;
}) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable
      accessibilityRole={multi ? 'checkbox' : 'tab'}
      // aria-* so the state also reaches screen readers on web
      aria-checked={multi ? selected : undefined}
      aria-selected={multi ? undefined : selected}
      onPress={onPress}
      {...hoverProps}
      style={[
        styles.chip,
        { minHeight: Math.max(layout.touchTarget - 4, s(40)), paddingHorizontal: s(16) },
        transition(reduced),
        selected ? styles.chipOn : hovered && styles.chipHover,
      ]}>
      <Txt v="label" color={selected ? colors.ink : colors.muted}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function ChipRow({ children, label }: { children: ReactNode; label: string }) {
  const s = useScale();
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={[styles.chipRow, { gap: s(space.sm) }]}>
      {children}
    </View>
  );
}

// ------------------------------------------------------------------ panels and states

/** A card with a heading row (and an optional action on the right, like "View all"). */
export function Panel({
  title, action, children, style, tone,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** A pastel fill instead of the white card. */
  tone?: PastelName;
}) {
  const s = useScale();
  return (
    <Card
      elevation={tone ? 'pastel' : 'clay'}
      style={[{ padding: s(22), borderRadius: s(radius.card), gap: s(space.lg) }, tone && { backgroundColor: pastel[tone].bg }, style]}>
      {(title || action) && (
        <View style={styles.panelHead}>
          {!!title && (
            <Txt v="h3" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </Txt>
          )}
          {action}
        </View>
      )}
      {children}
    </Card>
  );
}

/** One pattern for every empty list (wireframe p46): what happened, then a next step. */
export function EmptyState({ text, action }: { text: string; action?: { label: string; onPress: () => void } }) {
  const s = useScale();
  return (
    <View style={[styles.empty, { paddingVertical: s(20), gap: s(space.md) }]}>
      <Txt v="body" color={colors.muted} style={styles.center}>
        {text}
      </Txt>
      {action && <TextLink label={action.label} onPress={action.onPress} />}
    </View>
  );
}

/** Inline banner: danger for errors (with Try again), info for confirmations. */
export function Banner({
  text, tone = 'danger', onRetry, onClose,
}: {
  text: string;
  tone?: 'danger' | 'info';
  onRetry?: () => void;
  onClose?: () => void;
}) {
  const s = useScale();
  const danger = tone === 'danger';
  return (
    <FadeIn distance={6}>
      <View
        role={danger ? 'alert' : 'status'}
        accessibilityLiveRegion="polite"
        style={[
          styles.banner,
          { padding: s(14), paddingHorizontal: s(18), borderRadius: s(radius.item), gap: s(space.md) },
          danger ? styles.bannerDanger : styles.bannerInfo,
        ]}>
        <Txt v="label" color={danger ? colors.danger : colors.primaryDeep} style={{ flex: 1, minWidth: 180 }}>
          {text}
        </Txt>
        <View style={styles.bannerActions}>
          {onRetry && <TextLink label="Try again" onPress={onRetry} color={danger ? colors.danger : colors.primaryDeep} />}
          {onClose && <TextLink label="Dismiss" onPress={onClose} color={danger ? colors.danger : colors.primaryDeep} />}
        </View>
      </View>
    </FadeIn>
  );
}

/** Soft placeholder blocks while a page loads (no spinner jumping around). */
export function Skeleton({ height, style }: { height: number; style?: StyleProp<ViewStyle> }) {
  const s = useScale();
  return <View accessible={false} style={[styles.skeleton, { height: s(height), borderRadius: s(radius.card) }, style]} />;
}

/** Leave, Remove and Delete always ask first (spec section 11). */
export function ConfirmDialog({
  visible, title, message, confirmLabel, busy, error, onConfirm, onCancel, children,
}: {
  /** Extra controls between the message and the buttons (the optional removal reason). */
  children?: ReactNode;
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const s = useScale();
  if (!visible) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable accessibilityLabel="Close" onPress={onCancel} style={styles.dim}>
        <Pressable accessible={false} onPress={() => {}} style={[styles.dialogWrap, { maxWidth: s(460) }]}>
          <FadeIn distance={10}>
            <View role="alertdialog" aria-modal accessibilityLabel={title} style={[styles.dialog, { padding: s(26), gap: s(space.lg) }]}>
              <Txt v="h2" accessibilityRole="header">
                {title}
              </Txt>
              <Txt v="body" color={colors.muted}>
                {message}
              </Txt>
              {children}
              {!!error && (
                <Txt v="label" role="alert" color={colors.danger}>
                  {error}
                </Txt>
              )}
              <View style={styles.dialogButtons}>
                <Button label="Cancel" variant="outline" onPress={onCancel} disabled={busy} />
                <Button label={confirmLabel} onPress={onConfirm} busy={busy} />
              </View>
            </View>
          </FadeIn>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = createStyles({
  link: { minHeight: 24, justifyContent: 'center', cursor: 'pointer' },
  underline: { textDecorationLine: 'underline' },
  pillWrap: { flexDirection: 'row' },
  pill: { borderRadius: radius.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  chip: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    boxShadow: shadow.sm,
    cursor: 'pointer',
  },
  chipOn: { backgroundColor: colors.primaryPill, boxShadow: 'inset 0px 1px 0px rgba(255, 255, 255, 0.7)' },
  chipHover: { backgroundColor: colors.primarySoft },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  panelHead: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  empty: { alignItems: 'center' },
  center: { textAlign: 'center' },
  banner: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  bannerDanger: { backgroundColor: colors.dangerSoft },
  bannerInfo: { backgroundColor: colors.primarySoft },
  bannerActions: { flexDirection: 'row', gap: space.lg },
  skeleton: { backgroundColor: colors.sidebar, opacity: 0.8 },
  dim: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  dialogWrap: { width: '100%', cursor: 'auto' },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.panel, boxShadow: shadow.lg },
  dialogButtons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: space.md },
});
