import { router } from 'expo-router';
import { KeyRound } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { Button } from '@/components/button';
import { CenteredPage } from '@/components/card';
import { LineIcon } from '@/components/icon';
import { SUPPORT_CONTACT } from '@/config';
import { colors, createStyles, type } from '@/theme/tokens';

/** PUB-04 (p7). The contact placeholder is unresolved in the spec: set SUPPORT_CONTACT in src/config.ts. */
export default function ForgotPassword() {
  return (
    <CenteredPage>
      <View style={styles.iconCircle}>
        <LineIcon icon={KeyRound} color={colors.primary} size={26} />
      </View>
      <Text accessibilityRole="header" style={type.title}>
        Forgot your password?
      </Text>
      <View style={styles.texts}>
        <Text style={styles.text}>
          wORGit has no automatic reset. Contact the System Administrator at {SUPPORT_CONTACT} with your Student ID.
        </Text>
        <Text style={styles.text}>Already logged in? Change it in My Profile, Security.</Text>
      </View>
      <Button label="Back to log in" onPress={() => router.replace('/login')} style={styles.button} />
    </CenteredPage>
  );
}

const styles = createStyles({
  texts: { gap: 8 },
  text: { fontSize: 15, lineHeight: 22, color: colors.muted },
  button: { alignSelf: 'flex-start', paddingHorizontal: 28 },
  iconCircle: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
});
