import { View } from 'react-native';

import { useScale } from '@/hooks/use-scale';
import { createStyles, pastel, radius, shadow, type PastelName } from '@/theme/tokens';

import { Icon3D, type Icon3DName } from './icon';
import { useCountUp } from './motion';
import { Txt } from './ui';

/**
 * A pastel number card (ST-01, ST-06): the number and its label on the left, the 3D icon on the right.
 * row: one full-width row (narrow screens, so labels never break mid-word). small: tighter, for narrow grids.
 * value: a count (animated; two digits below 10, thousands with commas: 5,240) or ready text such as "72%" or "-".
 */
export function StatTile({
  tone, icon, value, label, row = false, small = false,
}: {
  tone: PastelName;
  icon: Icon3DName;
  value: number | string;
  label: string;
  row?: boolean;
  small?: boolean;
}) {
  const s = useScale();
  const counted = useCountUp(typeof value === 'number' ? value : 0, typeof value === 'number');
  const shown = typeof value === 'number' ? (counted < 10 ? String(counted).padStart(2, '0') : counted.toLocaleString('en-US')) : value;
  if (row) {
    return (
      <View
        accessible
        accessibilityLabel={`${label}: ${value}`}
        style={[styles.tile, { backgroundColor: pastel[tone].bg, padding: s(12), paddingHorizontal: s(16), borderRadius: s(radius.item), gap: s(14) }]}>
        <View style={{ flex: 1 }}>
          <Txt v="number" style={{ fontSize: s(30), lineHeight: s(36), fontVariant: ['tabular-nums'] }}>{shown}</Txt>
          <Txt v="label" color={pastel[tone].ink}>{label}</Txt>
        </View>
        <Icon3D name={icon} size={s(58)} />
      </View>
    );
  }
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[styles.tile, styles.grow, { backgroundColor: pastel[tone].bg, padding: s(small ? 14 : 18), borderRadius: s(radius.card), gap: s(10) }]}>
      <View style={{ flex: 1, minWidth: 0, gap: s(4) }}>
        <Txt v="number" style={{ fontSize: s(small ? 36 : 42), lineHeight: s(small ? 42 : 48), fontVariant: ['tabular-nums'] }}>{shown}</Txt>
        <Txt v="label" color={pastel[tone].ink} style={small && { fontSize: s(13), lineHeight: s(18) }}>{label}</Txt>
      </View>
      <Icon3D name={icon} size={s(small ? 48 : 68)} />
    </View>
  );
}

const styles = createStyles({
  tile: { flexDirection: 'row', alignItems: 'center', boxShadow: shadow.pastelCard },
  grow: { flex: 1, minWidth: 0 },
});
