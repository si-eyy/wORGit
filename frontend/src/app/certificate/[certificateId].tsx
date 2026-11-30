import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { CertificateView } from '@/api/types';
import { useSession } from '@/auth/session';
import { homeFor } from '@/auth/session-core';
import { Button } from '@/components/button';
import { LogoMark } from '@/components/logo';
import { Skeleton, Txt } from '@/components/ui';
import { useLoad } from '@/hooks/use-load';
import { longDate } from '@/lib/format';
import { colors, createStyles, font, space } from '@/theme/tokens';

/** Spec section 11: a serif for certificates (a system serif, so nothing extra has to be installed). */
const SERIF = Platform.select({ web: 'Georgia, "Times New Roman", serif', ios: 'Georgia', default: 'serif' });

/** Print only the certificate: no buttons, white page, landscape, the frame colours kept. */
const PRINT_CSS = `
@media print {
  @page { size: A4 landscape; margin: 10mm; }
  html, body { background: #ffffff !important; }
  #certificate-toolbar { display: none !important; }
  #certificate-page, #certificate-page > div { padding: 0 !important; gap: 0 !important; background: #ffffff !important; }
  #certificate {
    width: 275mm !important; height: 186mm !important; min-height: 0 !important; box-sizing: border-box;
    box-shadow: none !important; margin: 0 auto !important; break-inside: avoid; overflow: hidden;
  }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}`;

/**
 * ST-07 Certificate (p22-23): Back + Print and the printable certificate. Students open their own (from ST-06),
 * staff the ones of events they manage (AD-11 "View"); the backend checks both. No app frame, as in the design.
 */
export default function CertificateScreen() {
  const { certificateId } = useLocalSearchParams<{ certificateId: string }>();
  const { session } = useSession();
  const { width } = useWindowDimensions();
  const base = session?.role === 'STUDENT' ? '/api/student' : '/api/admin';
  const { data: c, loading } = useLoad<CertificateView>(certificateId ? `${base}/certificates/${encodeURIComponent(certificateId)}` : null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined' || document.getElementById('certificate-print')) return;
    const style = document.createElement('style');
    style.id = 'certificate-print';
    style.textContent = PRINT_CSS;
    document.head.appendChild(style);
  }, []);

  const w = Math.min(width - 32, 1000);
  const k = w / 1000; // every size below follows the certificate's width
  const back = () => {
    if (router.canGoBack()) router.back();
    else router.replace(session?.role === 'STUDENT' ? '/report' : session ? homeFor(session.role) : '/');
  };
  const canPrint = Platform.OS === 'web';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={[styles.page, { paddingVertical: space.xl }]} nativeID="certificate-page">
        <View nativeID="certificate-toolbar" style={[styles.toolbar, { width: w }]}>
          <Button label="Back" variant="outline" onPress={back} />
          {canPrint ? (
            <Button label="Print" onPress={() => window.print()} disabled={!c} />
          ) : (
            <Txt v="small" style={{ flex: 1, textAlign: 'right' }}>Open wORGit in a browser to print.</Txt>
          )}
        </View>

        {loading && !c ? (
          <Skeleton height={Math.round((w / 1.414) / 1)} style={{ width: w }} />
        ) : c ? (
          <View
            nativeID="certificate"
            accessible
            accessibilityLabel={`${c.title}. This certifies that ${c.studentName} ${c.text}. ${c.roleLine ?? ''} Issued ${longDate(c.dateIssued)}, ID ${c.certificateId}.`}
            style={[styles.outer, { width: w, minHeight: w < 600 ? undefined : w / 1.414, padding: Math.max(8, 14 * k), borderWidth: Math.max(2, 3 * k) }]}>
            <View style={[styles.inner, { borderWidth: Math.max(1.5, 2 * k), paddingVertical: Math.max(28, 56 * k), paddingHorizontal: Math.max(16, 48 * k), gap: Math.max(8, 14 * k) }]}>
              <LogoMark size={Math.max(34, 56 * k)} />
              <Text style={[styles.kicker, { fontSize: Math.max(10, 14 * k), letterSpacing: Math.max(1.5, 3 * k) }]}>
                WORGIT · BATANGAS STATE UNIVERSITY
              </Text>
              <Text accessibilityRole="header" style={[styles.serif, styles.title, { fontSize: Math.max(26, 54 * k), lineHeight: Math.max(32, 64 * k) }]}>
                {c.title}
              </Text>
              <Text style={[styles.plain, { fontSize: Math.max(13, 17 * k) }]}>This certifies that</Text>
              <Text style={[styles.serif, styles.name, { fontSize: Math.max(24, 46 * k), lineHeight: Math.max(30, 56 * k) }]}>
                {c.studentName}
              </Text>
              <View style={[styles.rule, { width: Math.max(120, 320 * k) }]} />
              <Text style={[styles.plain, { fontSize: Math.max(14, 19 * k), lineHeight: Math.max(20, 28 * k) }]}>{c.text}</Text>
              {!!c.roleLine && <Text style={[styles.plain, { fontSize: Math.max(13, 17 * k) }]}>{c.roleLine}</Text>}
              <Text style={[styles.meta, { fontSize: Math.max(12, 15 * k), marginTop: Math.max(6, 18 * k) }]}>
                Issued {longDate(c.dateIssued)} · ID {c.certificateId}
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = createStyles({
  safe: { flex: 1, backgroundColor: colors.background },
  page: { alignItems: 'center', gap: space.lg, paddingHorizontal: 16 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
  outer: {
    backgroundColor: colors.white,
    borderColor: colors.ink,
    boxShadow: '0px 18px 40px rgba(76, 58, 140, 0.14)',
  },
  inner: { flex: 1, borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  kicker: { color: colors.muted, ...font('600'), textAlign: 'center' },
  serif: { fontFamily: SERIF, fontWeight: '400', textAlign: 'center' },
  title: { color: colors.ink },
  name: { color: colors.primaryDeep },
  rule: { height: 1.5, backgroundColor: colors.line },
  plain: { color: colors.ink, ...font('400'), textAlign: 'center' },
  meta: { color: colors.muted, ...font('400'), textAlign: 'center' },
});
