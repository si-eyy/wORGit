import type { LucideIcon } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { colors, createStyles, space, type } from '@/theme/tokens';

import { Button } from './button';
import { CenteredPage } from './card';
import { LineIcon } from './icon';

export interface SysAction {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'outline';
}

/** SYS-01 to SYS-04 (p8 to p11): icon, title, one line of text, then the next step, in the website frame. */
export function SysPage({ icon, title, text, actions }: { icon: LucideIcon; title: string; text: string; actions: SysAction[] }) {
  return (
    <CenteredPage>
      <View style={styles.iconCircle}>
        <LineIcon icon={icon} color={colors.primary} size={26} />
      </View>
      <View style={styles.texts}>
        <Text accessibilityRole="header" style={type.title}>
          {title}
        </Text>
        <Text style={styles.text}>{text}</Text>
      </View>
      <View style={styles.actions}>
        {actions.map((a) => (
          <Button key={a.label} label={a.label} onPress={a.onPress} variant={a.variant ?? 'primary'} />
        ))}
      </View>
    </CenteredPage>
  );
}

const styles = createStyles({
  iconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  texts: { gap: space.sm },
  text: { fontSize: 15, color: colors.muted, lineHeight: 22 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
});
