import { Link, Redirect, router } from 'expo-router';
import { useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { ApiError } from '@/api/errors';
import { useSession } from '@/auth/session';
import { homeFor } from '@/auth/session-core';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { Icon3D, type Icon3DName } from '@/components/icon';
import { Logo } from '@/components/logo';
import { FadeIn } from '@/components/motion';
import { SitePage } from '@/components/site';
import { TextField, type TextFieldHandle } from '@/components/text-field';
import { colors, createStyles, motion, pastel, radius, shadow, space, type } from '@/theme/tokens';

/** p55: the banner shown when the database (or the server) cannot be reached. */
const UNREACHABLE = 'We could not reach the database. Try again in a moment.';

const POINTS: { icon: Icon3DName; text: string }[] = [
  { icon: 'organizations', text: 'Join organizations that fit your interests' },
  { icon: 'peers', text: 'Match with peers who share them' },
  { icon: 'achievements', text: 'Track your score, badges and certificates' },
];

/**
 * PUB-02 Log in (p5, p54, p55). "Student ID or admin ID" + password. Wrong id or password, and too many
 * attempts, show under the password; an unreachable database shows a banner. No Register link.
 * Wide screens: a lavender brand panel beside the form; smaller screens: the form card alone.
 */
export default function Login() {
  const { session, signIn } = useSession();
  const { width } = useWindowDimensions();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextFieldHandle>(null);

  if (session && !busy) {
    return <Redirect href={homeFor(session.role)} />;
  }
  const split = width >= 900;

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setFieldError(null);
    setBanner(null);
    try {
      const signedIn = await signIn(userId.trim(), password);
      router.replace(homeFor(signedIn.role));
    } catch (e) {
      const code = e instanceof ApiError ? e.code : 'NETWORK';
      if (code === 'AUTHENTICATION_FAILED' || code === 'TOO_MANY_ATTEMPTS') {
        setFieldError((e as ApiError).message);
      } else if (code === 'DATA_STORE' || code === 'NETWORK' || code === 'SERVICE_ERROR') {
        setBanner(UNREACHABLE);
      } else {
        setBanner((e as Error).message);
      }
      setBusy(false);
    }
  };

  const form = (
    <View style={styles.form}>
      {!split && <Logo />}
      <View style={styles.titles}>
        <Text accessibilityRole="header" style={type.title}>
          Log in
        </Text>
        <Text style={styles.subtitle}>Welcome back to campus.</Text>
      </View>
      {!!banner && (
        <FadeIn distance={-6}>
          <View role="alert" style={styles.banner}>
            <Text style={styles.bannerText}>{banner}</Text>
          </View>
        </FadeIn>
      )}
      <TextField
        label="Student ID or admin ID"
        value={userId}
        onChangeText={setUserId}
        placeholder="23-10457"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        password
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
        error={fieldError}
      />
      <Button label="Log in" onPress={submit} busy={busy} style={styles.submit} />
      <Link href="/forgot-password" style={styles.link}>
        Forgot password?
      </Link>
    </View>
  );

  return (
    <SitePage compact centered showLogIn={false}>
      <Card elevation="lg" style={[styles.card, split ? styles.cardSplit : styles.cardSingle]}>
        {split && (
          <View style={styles.brand}>
            <View style={styles.brandBody}>
              <Text style={styles.brandTitle}>Your campus, your people.</Text>
              <View style={styles.points}>
                {POINTS.map(({ icon, text: p }, i) => (
                  <FadeIn key={p} delay={200 + i * motion.stagger} style={styles.point}>
                    <View style={styles.pointCheck}>
                      <Icon3D name={icon} size={34} />
                    </View>
                    <Text style={styles.pointText}>{p}</Text>
                  </FadeIn>
                ))}
              </View>
            </View>
            <Text style={styles.brandNote}>Batangas State University accounts only.</Text>
          </View>
        )}
        <View style={split ? styles.formPane : undefined}>{form}</View>
      </Card>
    </SitePage>
  );
}

const styles = createStyles({
  card: { width: '100%', alignSelf: 'center', padding: 0, overflow: 'hidden' },
  cardSingle: { maxWidth: 440, padding: 28 },
  cardSplit: { maxWidth: 940, flexDirection: 'row', borderRadius: radius.panel },
  brand: { flex: 1, backgroundColor: pastel.lavender.bg, padding: 40, justifyContent: 'center', gap: space.xxl, boxShadow: 'inset -10px 0px 24px rgba(115, 87, 201, 0.06)' },
  brandBody: { gap: space.xl },
  brandTitle: { fontSize: 32, lineHeight: 38, fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  points: { gap: space.md },
  point: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pointCheck: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.clay },
  pointText: { flex: 1, fontSize: 15, lineHeight: 22, color: colors.ink, fontWeight: '700' },
  brandNote: { fontSize: 14, color: colors.muted },
  formPane: { flex: 1, padding: 40, justifyContent: 'center' },
  form: { gap: space.lg },
  titles: { gap: 4 },
  subtitle: { fontSize: 15, color: colors.muted },
  banner: { backgroundColor: colors.dangerSoft, borderRadius: 12, padding: space.md },
  bannerText: { fontSize: 14, color: colors.ink },
  submit: { minHeight: 50 },
  link: { fontSize: 14, color: colors.ink, fontWeight: '700', paddingVertical: 12, alignSelf: 'flex-start' },
});
