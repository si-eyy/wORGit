import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { useScale } from '@/hooks/use-scale';
import { colors, createStyles } from '@/theme/tokens';

import { Card } from './card';
import { Screen } from './screen';

/**
 * Slice 2 builds only the frame. Each menu item opens this page until its slice replaces it, so the
 * navigation, role guards and layout can be tried end to end now.
 */
export function PlaceholderScreen({
  title, subtitle, screenId, slice, children,
}: {
  title: string;
  subtitle?: string;
  screenId: string;
  slice: string;
  /** Parts of the screen that are already built (shown above the note). */
  children?: ReactNode;
}) {
  const s = useScale();
  return (
    <Screen title={title} subtitle={subtitle}>
      {children}
      <Card style={{ padding: s(24), borderRadius: s(22) }}>
        <Text style={[styles.text, { fontSize: s(15), lineHeight: s(22) }]}>
          {children ? `The rest of ${screenId} is built in slice ${slice}.` : `${screenId} is built in slice ${slice}.`}
        </Text>
      </Card>
    </Screen>
  );
}

const styles = createStyles({
  text: { fontSize: 15, color: colors.muted },
});
