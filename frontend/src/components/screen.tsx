import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { colors, createStyles, layout, space, type } from '@/theme/tokens';

import { useScale } from '@/hooks/use-scale';

import { useHeaderActions, useShellBottomInset } from './app-shell';
import { FadeIn } from './motion';

/**
 * A signed-in page: title and subtitle on the left, the shell's bell + avatar on the right (wide screens).
 * It uses the whole width beside the sidebar and grows with the screen (hooks/use-scale).
 */
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  const actions = useHeaderActions();
  const bottom = useShellBottomInset();
  const s = useScale();
  const pad = s(layout.outerMargin + space.sm);
  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={[styles.content, { padding: pad, paddingBottom: bottom + s(space.xl) }]}
      keyboardShouldPersistTaps="handled">
      <View style={[styles.header, { gap: s(space.lg) }]}>
        <View style={styles.titles}>
          <Text accessibilityRole="header" style={[type.title, { fontSize: s(28), lineHeight: s(36) }]}>
            {title}
          </Text>
          {!!subtitle && <Text style={[styles.subtitle, { fontSize: s(15), lineHeight: s(22) }]}>{subtitle}</Text>}
        </View>
        {actions}
      </View>
      <FadeIn key={title} delay={60} style={[styles.body, { marginTop: s(space.xl), gap: s(space.lg) }]}>
        {children}
      </FadeIn>
    </ScrollView>
  );
}

const styles = createStyles({
  scroll: { flex: 1 },
  content: { width: '100%' },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.lg },
  titles: { flex: 1, gap: 4 },
  subtitle: { fontSize: 15, color: colors.muted },
  body: { marginTop: space.xl, gap: space.lg },
});
