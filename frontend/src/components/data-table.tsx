import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, radius, space } from '@/theme/tokens';

import { Txt } from './ui';

export interface Column<T> {
  key: string;
  label: string;
  /** Relative width on wide screens. */
  flex?: number;
  /** The cell; strings are drawn as body text. */
  render: (row: T) => ReactNode;
  /** Right-align (amounts). */
  end?: boolean;
  /** Left out of the phone card's label: value lines (shown in the card title instead). */
  title?: boolean;
}

/**
 * A table on tablet and desktop; on phone every row becomes a stacked card (spec section 10). The actions
 * column (buttons) goes to the bottom of the card.
 */
export function DataTable<T>({
  columns, rows, rowKey, actions, rowLabel, actionsFlex = 2.2, corner,
}: {
  /** A small icon action (Remove): top right of the phone card; above the other buttons on wide screens. */
  corner?: (row: T) => ReactNode;
  /** Width of the buttons column on wide screens (relative to the column flexes). */
  actionsFlex?: number;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  actions?: (row: T) => ReactNode;
  /** What a screen reader hears for the whole row. */
  rowLabel?: (row: T) => string;
}) {
  const s = useScale();
  const phone = useBreakpoint() === 'phone';
  const cell = (node: ReactNode) => (typeof node === 'string' || typeof node === 'number' ? <Txt v="body">{node}</Txt> : node);

  if (phone) {
    return (
      <View style={{ gap: s(space.md) }}>
        {rows.map((row) => {
          const title = columns.find((c) => c.title);
          return (
            <View key={rowKey(row)} accessibilityLabel={rowLabel?.(row)} style={[styles.card, { padding: s(14), gap: s(6), borderRadius: s(radius.item) }]}>
              {corner && <View style={styles.corner}>{corner(row)}</View>}
              {title && <Txt v="h3" style={corner && { paddingRight: 44 }}>{title.render(row)}</Txt>}
              {columns.filter((c) => !c.title).map((c) => (
                <View key={c.key} style={styles.line}>
                  <Txt v="small" style={{ width: s(110) }}>{c.label}</Txt>
                  <View style={{ flex: 1, minWidth: 0, alignItems: 'flex-start' }}>{cell(c.render(row))}</View>
                </View>
              ))}
              {actions && <View style={[styles.actions, { gap: s(space.sm), marginTop: s(10) }]}>{actions(row)}</View>}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View>
      <View style={[styles.tr, styles.head, { paddingVertical: s(10), gap: s(space.md) }]}>
        {columns.map((c) => (
          <View key={c.key} style={[{ flex: c.flex ?? 1, minWidth: 0 }, c.end && styles.end]}>
            <Txt v="tiny">{c.label}</Txt>
          </View>
        ))}
        {(actions || corner) && <View style={{ flex: actionsFlex }} />}
      </View>
      {rows.map((row, i) => (
        <View
          key={rowKey(row)}
          accessibilityLabel={rowLabel?.(row)}
          style={[styles.tr, { paddingVertical: s(corner ? 16 : 12), gap: s(space.md) }, i < rows.length - 1 && styles.rowLine]}>
          {columns.map((c) => (
            <View key={c.key} style={[{ flex: c.flex ?? 1, minWidth: 0 }, c.end && styles.end]}>
              {cell(c.render(row))}
            </View>
          ))}
          {(actions || corner) && (
            <View style={{ flex: actionsFlex, alignItems: 'flex-end', gap: s(14) }}>
              {corner && corner(row)}
              {actions && <View style={[styles.actions, styles.actionsEnd, { gap: s(space.sm) }]}>{actions(row)}</View>}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = createStyles({
  tr: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xs },
  head: { borderBottomWidth: 1, borderBottomColor: colors.line },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.line },
  end: { alignItems: 'flex-end' },
  card: { backgroundColor: colors.background },
  corner: { position: 'absolute', top: 6, right: 6, zIndex: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  actionsEnd: { justifyContent: 'flex-end' },
});
