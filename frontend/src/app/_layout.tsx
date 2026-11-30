import {
  Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, useFonts,
} from '@expo-google-fonts/nunito';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SessionProvider, useSession } from '@/auth/session';
import { GenderPrompt } from '@/components/gender-prompt';
import { colors } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  // Nunito in five weights (theme/tokens.ts font()). A font that fails to load falls back to the system font.
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular, Nunito_500Medium, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold,
  });
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <RootNavigator fontsReady={fontsLoaded || !!fontError} />
      <GenderPrompt />
    </SessionProvider>
  );
}

/**
 * Who may open what (checked again by the backend on every request):
 * - public: landing, log in, forgot password, the SYS pages;
 * - signed in as a student: the (student) area; signed in as staff: /admin; either: a certificate (ST-07).
 * Signed out -> Log in. Signed in but the other role's area -> SYS-01 (spec section 2, ASSUMED there).
 */
function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const { session, loading } = useSession();
  const ready = !loading && fontsReady;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null; // the native splash screen stays up while the secure store and the fonts load
  }
  const signedIn = !!session;
  const student = session?.role === 'STUDENT';

  return (
    <Stack screenOptions={{ headerShown: false, animation: 'none', contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="access-denied" />
      <Stack.Screen name="invalid-request" />
      <Stack.Screen name="service-error" />
      <Stack.Screen name="page-not-found" />
      <Stack.Protected guard={signedIn} redirectTo="/login">
        {/* ST-07: students see their own, staff the ones of events they manage (checked by the backend) */}
        <Stack.Screen name="certificate/[certificateId]" />
        <Stack.Protected guard={student} redirectTo="/access-denied">
          <Stack.Screen name="(student)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn && !student} redirectTo="/access-denied">
          <Stack.Screen name="admin" />
        </Stack.Protected>
      </Stack.Protected>
    </Stack>
  );
}
