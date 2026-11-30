import { useState } from 'react';
import { View } from 'react-native';

import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, radius, space } from '@/theme/tokens';

import { TextLink, Txt } from './ui';

const FIRST = 8;

/**
 * "Members per organization" (AD-01): one horizontal bar per organization, largest first, the count at the
 * bar's end. One series, so one colour and no legend (the panel title names it); the label and the count carry
 * the meaning, never the colour. Long lists show the first 8 and a "Show all" link.
 */
export function BarList({ items }: { items: { key: string; label: string; value: number }[] }) {
  const s = useScale();
  const phone = useBreakpoint() === 'phone';
  const [all, setAll] = useState(false);
  const sorted = [...items].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  const shown = all ? sorted : sorted.slice(0, FIRST);
  const max = Math.max(1, ...sorted.map((i) => i.value));
  return (
    <View style={{ gap: s(phone ? 12 : 10) }}>
      {shown.map((i) => (
        <View
          key={i.key}
          accessible
          accessibilityLabel={`${i.label}: ${i.value} ${i.value === 1 ? 'member' : 'members'}`}
          style={[phone ? styles.stack : styles.row, { gap: s(phone ? 4 : 12) }]}>
          <Txt v="label" numberOfLines={phone ? 2 : 1} style={phone ? undefined : { width: '34%' }}>
            {i.label}
          </Txt>
          <View style={[styles.row, { flex: phone ? undefined : 1, gap: s(10) }]}>
            <View style={[styles.track, { height: s(14) }]}>
              <View style={[styles.bar, { width: `${Math.max(2, (i.value / max) * 100)}%` }]} />
            </View>
            <Txt v="label" style={{ minWidth: s(34), textAlign: 'right', fontVariant: ['tabular-nums'] }}>{i.value}</Txt>
          </View>
        </View>
      ))}
      {sorted.length > FIRST && (
        <TextLink label={all ? 'Show fewer' : `Show all (${sorted.length})`} onPress={() => setAll((a) => !a)} />
      )}
    </View>
  );
}

const styles = createStyles({
  row: { flexDirection: 'row', alignItems: 'center' },
  stack: { gap: space.xs },
  track: { flex: 1, backgroundColor: colors.sidebar, borderRadius: radius.pill, overflow: 'hidden' },
  bar: { height: '100%', backgroundColor: colors.primary, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
});
