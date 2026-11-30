import { useState } from 'react';
import { Pressable, View } from 'react-native';

import type { WeekDay } from '@/api/types';
import { useScale } from '@/hooks/use-scale';
import { dayBreakdown, FULL_DAY, todayIndex } from '@/lib/week';
import { colors, createStyles, space } from '@/theme/tokens';

import { transition } from './hover';
import { useReducedMotion } from './motion';
import { Txt } from './ui';

/**
 * Engagement points per day, Monday to Sunday (one series, so no legend: the card title names it). Columns are
 * capped at 24 px with a rounded top, on one hairline baseline. Days after today have no column yet. Hover,
 * focus or tap shows a day's points and what they came from; the same text is each column's accessible label.
 */
export function WeekChart({ week }: { week: WeekDay[] }) {
  const s = useScale();
  const today = todayIndex(week);
  const [selected, setSelected] = useState<number | null>(null);
  const shown = selected ?? today;
  const max = Math.max(10, ...week.map((d) => d.points ?? 0));
  const plot = s(150);
  const day = week[shown];

  return (
    <View style={{ gap: s(space.md) }}>
      <View style={[styles.plot, { height: plot + s(26) }]}>
        {week.map((d, i) => (
          <Column
            key={d.date}
            day={d}
            height={plot}
            max={max}
            isToday={i === today}
            active={i === shown}
            onSelect={() => setSelected(i)}
            onLeave={() => setSelected(null)}
          />
        ))}
      </View>
      <View style={styles.baseline} />
      <View style={styles.labels}>
        {week.map((d, i) => (
          <View key={d.date} style={styles.labelCell}>
            <Txt v="tiny" weight={i === today ? '800' : '600'} color={i === today ? colors.ink : colors.muted}>
              {d.day}
            </Txt>
          </View>
        ))}
      </View>
      {day && (
        <View accessibilityLiveRegion="polite" style={[styles.detail, { padding: s(12), borderRadius: s(14) }]}>
          <Txt v="label">
            {shown === today ? 'Today' : FULL_DAY[day.day] ?? day.day}:{' '}
            {day.points === undefined || day.points === null ? 'not yet' : `${day.points} ${day.points === 1 ? 'point' : 'points'}`}
          </Txt>
          {day.points !== undefined && day.points !== null && <Txt v="small">{dayBreakdown(day)}</Txt>}
        </View>
      )}
    </View>
  );
}

function Column({
  day, height, max, isToday, active, onSelect, onLeave,
}: {
  day: WeekDay;
  height: number;
  max: number;
  isToday: boolean;
  active: boolean;
  onSelect: () => void;
  onLeave: () => void;
}) {
  const s = useScale();
  const reduced = useReducedMotion();
  const future = day.points === undefined || day.points === null;
  const value = day.points ?? 0;
  // a day with 0 points still shows a 3 px stub, so "nothing yet" reads differently from "not yet"
  const barHeight = future ? 0 : Math.max(s(3), Math.round((value / max) * height));
  const label = `${FULL_DAY[day.day] ?? day.day}${isToday ? ' (today)' : ''}: ${future ? 'not yet' : `${value} points, ${dayBreakdown(day)}`}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      aria-pressed={active}
      onPress={onSelect}
      onFocus={onSelect}
      onHoverIn={onSelect}
      onHoverOut={onLeave}
      style={styles.column}>
      <View style={[styles.valueSlot, { height: s(22) }]}>
        {active && !future && (
          <Txt v="tiny" color={colors.ink}>
            {value}
          </Txt>
        )}
      </View>
      <View style={[styles.track, { height }]}>
        {future ? (
          <View style={[styles.future, { width: Math.min(s(24), 24 * 1.3), height: s(3) }]} />
        ) : (
          <View
            style={[
              styles.bar,
              {
                height: barHeight,
                width: Math.min(s(24), 24 * 1.3),
                backgroundColor: active ? colors.primaryDeep : colors.primary,
              },
              transition(reduced, 'height, background-color'),
            ]}
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = createStyles({
  plot: { flexDirection: 'row', alignItems: 'flex-end' },
  column: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', cursor: 'pointer' },
  valueSlot: { justifyContent: 'flex-end' },
  track: { justifyContent: 'flex-end', alignItems: 'center' },
  bar: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  future: { backgroundColor: colors.line, borderRadius: 2 },
  baseline: { height: 1, backgroundColor: colors.line, marginTop: -space.md },
  labels: { flexDirection: 'row', marginTop: -space.xs },
  labelCell: { flex: 1, alignItems: 'center' },
  detail: { backgroundColor: colors.background, gap: 2 },
});
