import { Redirect, router } from 'expo-router';
import { Check, ChevronDown, Sparkles } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, useWindowDimensions, View } from 'react-native';

import { useSession } from '@/auth/session';
import { homeFor } from '@/auth/session-core';
import { Button } from '@/components/button';
import { Card } from '@/components/card';
import { useFluid } from '@/components/container';
import { Grid } from '@/components/grid';
import { transition, useHover } from '@/components/hover';
import { Avatar } from '@/components/avatar';
import { Icon3D, LineIcon, type Icon3DName } from '@/components/icon';
import { Bounce, FadeIn, Reveal, useCountUp, useReducedMotion } from '@/components/motion';
import { Section, SitePage, useScrollTo, type SiteLink } from '@/components/site';
import { SUPPORT_CONTACT } from '@/config';
import { colors, createStyles, layout, motion, pastel, pastelCycle, radius, shadow, space, type PastelName } from '@/theme/tokens';

const LINKS: SiteLink[] = [
  { label: 'Features', section: 'features' },
  { label: 'How it works', section: 'how' },
  { label: 'Who it’s for', section: 'roles' },
  { label: 'FAQ', section: 'faq' },
];

/**
 * PUB-01 Landing as a website (no registration: every call to action is "Log in", spec section 0).
 * Sections: hero with a sample preview, features, how it works, roles, FAQ, closing call to action, footer.
 * The preview cards hold sample placeholders, as in the p4 wireframe.
 */
export default function Landing() {
  const { session } = useSession();
  if (session) {
    return <Redirect href={homeFor(session.role)} />;
  }
  return (
    <SitePage links={LINKS}>
      <Hero />
      <Features />
      <HowItWorks />
      <Roles />
      <Faq />
      <Closing />
    </SitePage>
  );
}

/* ---------- shared bits ---------- */

function useColumns(desktop: number, tablet: number) {
  const { width } = useWindowDimensions();
  return width >= 1024 ? desktop : width >= 640 ? tablet : 1;
}

function SectionHeading({ eyebrow, title, text, center = false }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  const fluid = useFluid();
  return (
    <Reveal style={[styles.heading, center && styles.headingCenter]}>
      <Text style={[styles.eyebrow, center && styles.textCenter]}>{eyebrow}</Text>
      <Text accessibilityRole="header" style={[styles.h2, { fontSize: fluid(28, 40), lineHeight: fluid(34, 48) }, center && styles.textCenter]}>
        {title}
      </Text>
      {!!text && <Text style={[styles.sectionLead, center && styles.textCenter]}>{text}</Text>}
    </Reveal>
  );
}

/* ---------- hero ---------- */

function Hero() {
  const { width } = useWindowDimensions();
  const fluid = useFluid();
  const scrollTo = useScrollTo();
  const twoColumns = width >= 960;

  return (
    <Section style={{ paddingTop: width >= 1024 ? 72 : 40 }}>
      <View style={[styles.hero, twoColumns && styles.heroWide]}>
        <View style={[styles.heroText, twoColumns && styles.heroHalf]}>
          <FadeIn>
            <View style={styles.tag}>
              <LineIcon icon={Sparkles} color={colors.primary} size={16} />
              <Text style={styles.tagText}>Batangas State University only</Text>
            </View>
          </FadeIn>
          <FadeIn delay={motion.stagger}>
            <Text accessibilityRole="header" style={[styles.h1, { fontSize: fluid(38, 64), lineHeight: fluid(44, 70) }]}>
              Find your org.{'\n'}Meet your people.{'\n'}
              <Text style={{ color: colors.primary }}>Grow.</Text>
            </Text>
          </FadeIn>
          <FadeIn delay={motion.stagger * 2}>
            <Text style={[styles.lead, { fontSize: fluid(16, 19), lineHeight: fluid(24, 29) }]}>
              A safe, campus-only space to discover organizations, match with peers who share your interests, and
              track your engagement.
            </Text>
          </FadeIn>
          <FadeIn delay={motion.stagger * 3} style={styles.heroActions}>
            <Button label="Log in" onPress={() => router.push('/login')} style={styles.heroButton} />
            <Button label="See how it works" variant="outline" onPress={() => scrollTo('how')} style={styles.heroButton} />
          </FadeIn>
          <FadeIn delay={motion.stagger * 4} style={styles.trust}>
            {['Campus-only accounts', 'Interest-based matching', 'Certificates on record'].map((t) => (
              <View key={t} style={styles.trustItem}>
                <View style={styles.trustCheck}>
                  <LineIcon icon={Check} color={colors.white} size={12} />
                </View>
                <Text style={styles.trustText}>{t}</Text>
              </View>
            ))}
          </FadeIn>
        </View>

        <FadeIn delay={motion.stagger * 2} distance={28} style={[styles.previewWrap, twoColumns && styles.heroHalf]}>
          <Preview />
        </FadeIn>
      </View>
    </Section>
  );
}

/** Sample of the signed-in app: one panel, three cards stacked on a grid (nothing overlaps). */
function Preview() {
  const reduced = useReducedMotion();
  const { width } = useWindowDimensions();
  const pad = width < 640 ? space.lg : space.xl;
  const [started, setStarted] = useState(false);
  const score = useCountUp(411, started);
  const [bar] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = setTimeout(() => setStarted(true), 450);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (!started) return;
    if (reduced) {
      bar.setValue(1);
      return;
    }
    const a = Animated.timing(bar, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [started, reduced, bar]);

  const barWidth = bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '72%'] });
  const matchWidth = bar.interpolate({ inputRange: [0, 1], outputRange: ['0%', '86%'] });

  return (
    <View style={[styles.preview, { padding: pad }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <View style={styles.previewTop}>
        <View style={styles.dots}>
          {[colors.primary, colors.faint, colors.line].map((c) => (
            <View key={c} style={[styles.dot, { backgroundColor: c }]} />
          ))}
        </View>
        <Text style={styles.previewTitle}>Your week on wORGit</Text>
      </View>

      <View style={[styles.previewCard, width < 400 && { padding: space.md }]}>
        <View style={styles.row}>
          <View style={[styles.iconTile, { backgroundColor: pastel.cream.bg }]}>
            <Icon3D name="organizations" size={34} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.sampleTitle}>Developers Guild</Text>
            <Text style={styles.sampleSub}>Technology · 42 members</Text>
          </View>
          <View style={styles.fakeButton}>
            <Text style={styles.fakeButtonText}>Join</Text>
          </View>
        </View>
      </View>

      <View style={[styles.previewCard, width < 400 && { padding: space.md }]}>
        <View style={styles.row}>
          <Avatar name="Mika S." avatarId="female-01" size={44} />
          <View style={styles.flex}>
            <Text style={styles.sampleTitle}>Mika S.</Text>
            <Text style={styles.sampleSub}>3 shared interests</Text>
          </View>
          <Text style={styles.matchValue}>86%</Text>
        </View>
        <View style={styles.trackLight}>
          <Animated.View style={[styles.fillRed, { width: matchWidth }]} />
        </View>
        <View style={styles.chips}>
          {['Technology', 'Design', 'Music'].map((c) => (
            <Text key={c} style={styles.chip}>
              {c}
            </Text>
          ))}
        </View>
      </View>

      <View style={styles.score}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.scoreLabel}>Engagement score</Text>
            <Text style={styles.scoreValue}>{score}</Text>
          </View>
          <Icon3D name="engagementScore" size={56} />
        </View>
        <View style={styles.trackDark}>
          <Animated.View style={[styles.fillWhite, { width: barWidth }]} />
        </View>
      </View>
    </View>
  );
}

/* ---------- features ---------- */

const FEATURES: { icon: Icon3DName; title: string; text: string }[] = [
  { icon: 'organizations', title: 'Find', text: 'Browse, filter and join organizations that match what you care about.' },
  { icon: 'peers', title: 'Meet', text: 'See peers ranked by the interests you share, and say hello.' },
  { icon: 'chats', title: 'Talk', text: 'Lobby, interest and organization rooms, plus private chats.' },
  { icon: 'report', title: 'Grow', text: 'Your engagement score, badges and certificates in one report.' },
];

function Features() {
  const columns = useColumns(4, 2);
  return (
    <Section id="features" tone="white">
      <SectionHeading
        center
        eyebrow="What you can do"
        title="Everything campus org life needs"
        text="Four simple tools, built around how students actually find their people."
      />
      <Grid columns={columns} gap={space.lg} style={styles.sectionBody}>
        {FEATURES.map((f, i) => (
          <Reveal key={f.title} delay={i * motion.stagger} fill>
            <FeatureCard {...f} tone={pastelCycle[i % pastelCycle.length]} />
          </Reveal>
        ))}
      </Grid>
    </Section>
  );
}

function FeatureCard({ icon, title, text, tone }: { icon: Icon3DName; title: string; text: string; tone: PastelName }) {
  return (
    <Card lift elevation="pastel" style={[styles.feature, styles.fill, { backgroundColor: pastel[tone].bg }]}>
      {(hovered) => (
        <>
          <View style={styles.featureHead}>
            <Text accessibilityRole="header" style={[styles.featureTitle, { color: pastel[tone].ink }]}>
              {title}
            </Text>
            <Bounce active={hovered}>
              <Icon3D name={icon} size={96} />
            </Bounce>
          </View>
          <Text style={styles.cardText}>{text}</Text>
        </>
      )}
    </Card>
  );
}

/* ---------- how it works ---------- */

const STEPS = [
  { icon: 'profile' as Icon3DName, title: 'Log in with your ID', text: 'Use the Student ID and password the System Administrator gave you. There is no sign-up form.' },
  { icon: 'applications' as Icon3DName, title: 'Set your interests', text: 'Pick what you care about in My Profile. wORGit uses it to rank organizations and peers for you.' },
  { icon: 'achievements' as Icon3DName, title: 'Join, talk and grow', text: 'Join organizations, chat in rooms, attend events and collect certificates as your score grows.' },
];

function HowItWorks() {
  const columns = useColumns(3, 3);
  return (
    <Section id="how">
      <SectionHeading center eyebrow="How it works" title="Up and running in three steps" />
      <Grid columns={columns} gap={space.lg} style={styles.sectionBody}>
        {STEPS.map((s, i) => (
          <Reveal key={s.title} delay={i * motion.stagger} fill>
            <Card lift elevation="pastel" style={[styles.step, styles.fill, { backgroundColor: pastel[pastelCycle[(i + 1) % pastelCycle.length]].bg }]}>
              <View style={styles.rowBetween}>
                <View style={styles.stepNumber}>
                  <Text style={styles.stepNumberText}>{i + 1}</Text>
                </View>
                <Icon3D name={s.icon} size={56} />
              </View>
              <Text accessibilityRole="header" style={styles.cardTitle}>
                {s.title}
              </Text>
              <Text style={styles.cardText}>{s.text}</Text>
            </Card>
          </Reveal>
        ))}
      </Grid>
    </Section>
  );
}

/* ---------- roles ---------- */

const ROLES = {
  students: {
    label: 'Students',
    title: 'For students',
    text: 'Everything you need to find your place on campus and show what you have done.',
    points: [
      'Browse and join organizations',
      'Peer matches ranked by shared interests',
      'Lobby, interest and organization rooms, plus private chats',
      'Notifications for applications, events and certificates',
      'An engagement report with your score, badges and certificates',
    ],
  },
  staff: {
    label: 'Officers and advisers',
    title: 'For officers, advisers and administrators',
    text: 'Run organizations without the spreadsheets. Each role sees only what it manages.',
    points: [
      'Organizations, membership applications and payment records',
      'Events with attendance and certificates (facilitators)',
      'Chat moderation (facilitators and the System Administrator)',
      'Student summaries (advisers and the System Administrator)',
      'A dashboard of the numbers that matter',
    ],
  },
} as const;

type RoleKey = keyof typeof ROLES;

function Roles() {
  const { width } = useWindowDimensions();
  const [tab, setTab] = useState<RoleKey>('students');
  const role = ROLES[tab];
  const wide = width >= 960;

  return (
    <Section id="roles" tone="white">
      <View style={[styles.roles, wide && styles.rolesWide]}>
        <View style={[styles.rolesIntro, wide && styles.heroHalf]}>
          <SectionHeading eyebrow="Who it’s for" title="One platform, the right view for every role" />
          <View role="tablist" style={styles.tabs}>
            {(Object.keys(ROLES) as RoleKey[]).map((key) => (
              <Tab key={key} label={ROLES[key].label} selected={tab === key} onPress={() => setTab(key)} />
            ))}
          </View>
        </View>

        <View style={[wide && styles.heroHalf]}>
          <FadeIn key={tab} distance={12}>
            <Card elevation="md" style={styles.roleCard}>
              <Text accessibilityRole="header" style={styles.roleTitle}>
                {role.title}
              </Text>
              <Text style={styles.cardText}>{role.text}</Text>
              <View style={styles.points}>
                {role.points.map((p) => (
                  <View key={p} style={styles.point}>
                    <View style={styles.pointCheck}>
                      <LineIcon icon={Check} color={colors.primary} size={14} />
                    </View>
                    <Text style={styles.pointText}>{p}</Text>
                  </View>
                ))}
              </View>
            </Card>
          </FadeIn>
        </View>
      </View>
    </Section>
  );
}

function Tab({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable
      role="tab"
      aria-selected={selected}
      accessibilityState={{ selected }}
      onPress={onPress}
      {...hoverProps}
      style={[styles.tab, transition(reduced), selected ? styles.tabSelected : hovered && styles.tabHover]}>
      <Text style={[styles.tabText, selected && { fontWeight: '800' }]}>{label}</Text>
    </Pressable>
  );
}

/* ---------- FAQ ---------- */

const FAQ = [
  {
    q: 'How do I get an account?',
    a: 'There is no sign-up. The System Administrator creates accounts for Batangas State University students and staff and gives you your ID.',
  },
  {
    q: 'Who can use wORGit?',
    a: 'Only Batangas State University students, organization facilitators, faculty advisers and the System Administrator.',
  },
  {
    q: 'I forgot my password. What now?',
    a: `wORGit has no automatic reset. Contact the System Administrator at ${SUPPORT_CONTACT} with your Student ID.`,
  },
  {
    q: 'Can I pay organization fees here?',
    a: 'No. Payments in wORGit are records kept by officers. Money is handled outside the app.',
  },
];

function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <Section id="faq">
      <View style={styles.faq}>
        <SectionHeading center eyebrow="FAQ" title="Questions, answered" />
        <View style={[styles.sectionBody, styles.faqList]}>
          {FAQ.map((item, i) => (
            <Reveal key={item.q} delay={i * 60}>
              <FaqItem q={item.q} a={item.a} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
            </Reveal>
          ))}
        </View>
      </View>
    </Section>
  );
}

function FaqItem({ q, a, open, onToggle }: { q: string; a: string; open: boolean; onToggle: () => void }) {
  const reduced = useReducedMotion();
  const [turn] = useState(() => new Animated.Value(open ? 1 : 0));
  useEffect(() => {
    Animated.timing(turn, {
      toValue: open ? 1 : 0,
      duration: reduced ? 0 : 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [open, reduced, turn]);
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <Card elevation={open ? 'md' : 'sm'} style={styles.faqItem}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={styles.faqQuestion}>
        <Text style={styles.faqQ}>{q}</Text>
        <Animated.View style={{ transform: [{ rotate }] }}>
          <LineIcon icon={ChevronDown} color={open ? colors.primary : colors.ink} />
        </Animated.View>
      </Pressable>
      {open && (
        <FadeIn distance={-6}>
          <Text style={styles.faqA}>{a}</Text>
        </FadeIn>
      )}
    </Card>
  );
}

/* ---------- closing call to action ---------- */

function Closing() {
  const fluid = useFluid();
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  return (
    <Section style={{ paddingTop: 0 }}>
      <Reveal>
        <View style={[styles.closing, wide && styles.closingWide]}>
          <View style={[styles.closingText, wide && styles.flex]}>
            <Text accessibilityRole="header" style={[styles.closingTitle, { fontSize: fluid(26, 36), lineHeight: fluid(32, 44) }]}>
              Ready to find your org?
            </Text>
            <Text style={styles.closingLead}>Log in with your Student ID and start exploring.</Text>
          </View>
          <Icon3D name="achievements" size={wide ? 96 : 72} />
          <Button label="Log in" onPress={() => router.push('/login')} style={[styles.closingButton, wide && styles.closingButtonWide]} />
        </View>
      </Reveal>
    </Section>
  );
}

const styles = createStyles({
  flex: { flex: 1, minWidth: 0 },
  fill: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  textCenter: { textAlign: 'center' },

  heading: { gap: space.sm, maxWidth: 760 },
  headingCenter: { alignSelf: 'center', alignItems: 'center' },
  eyebrow: { fontSize: 14, fontWeight: '700', color: colors.primary, letterSpacing: 1, textTransform: 'uppercase' },
  h2: { fontWeight: '800', color: colors.ink, letterSpacing: -0.6 },
  sectionLead: { fontSize: 17, lineHeight: 26, color: colors.muted },
  sectionBody: { marginTop: 40 },

  hero: { gap: 48 },
  heroWide: { flexDirection: 'row', alignItems: 'center', gap: 64 },
  heroHalf: { flex: 1, minWidth: 0 },
  heroText: { gap: space.lg },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6,
  },
  tagText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  h1: { fontWeight: '800', color: colors.ink, letterSpacing: -1.2 },
  lead: { color: colors.muted, maxWidth: 540 },
  heroActions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.xs },
  heroButton: { paddingHorizontal: 28, minHeight: 50 },
  trust: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: space.sm, marginTop: space.xs },
  trustItem: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  trustCheck: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  trustText: { fontSize: 14, fontWeight: '600', color: colors.ink },

  previewWrap: { alignItems: 'center' },
  preview: {
    width: '100%', maxWidth: 460, backgroundColor: colors.white, borderRadius: radius.panel, padding: space.xl,
    gap: space.md, boxShadow: shadow.lg,
  },
  previewTop: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.xs },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  previewTitle: { fontSize: 14, fontWeight: '700', color: colors.muted },
  previewCard: { backgroundColor: colors.background, borderRadius: radius.card, padding: space.lg, gap: space.md },
  sampleTitle: { fontSize: 16, fontWeight: '700', color: colors.ink },
  sampleSub: { fontSize: 14, color: colors.muted },
  iconTile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  fakeButton: { backgroundColor: colors.primary, borderRadius: radius.pill, paddingHorizontal: 18, paddingVertical: 8 },
  fakeButtonText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  matchValue: { fontSize: 16, fontWeight: '800', color: colors.primary },
  trackLight: { height: 6, borderRadius: 3, backgroundColor: colors.line, overflow: 'hidden' },
  fillRed: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    backgroundColor: colors.line, color: colors.ink, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4,
    fontSize: 14, overflow: 'hidden',
  },
  score: { backgroundColor: pastel.lavender.bg, borderRadius: radius.card, padding: space.lg, gap: space.sm, boxShadow: shadow.pastelCard },
  scoreLabel: { color: pastel.lavender.ink, fontSize: 14, fontWeight: '700' },
  scoreValue: { color: colors.ink, fontSize: 36, fontWeight: '800', fontVariant: ['tabular-nums'] },
  trackDark: { height: 8, borderRadius: 4, backgroundColor: colors.white, overflow: 'hidden' },
  fillWhite: { height: 8, borderRadius: 4, backgroundColor: colors.primaryBright },

  iconBadge: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  feature: { gap: space.sm, paddingTop: space.lg },
  featureHead: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.sm },
  featureTitle: { fontSize: 22, fontWeight: '800', marginTop: space.md, flexShrink: 1 },
  cardTitle: { fontSize: 19, fontWeight: '700', color: colors.ink },
  cardText: { fontSize: 15, lineHeight: 23, color: colors.muted },

  step: { gap: space.md },
  stepNumber: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', boxShadow: shadow.primary },
  stepNumberText: { color: colors.white, fontSize: 16, fontWeight: '800' },

  roles: { gap: 40 },
  rolesWide: { flexDirection: 'row', alignItems: 'center', gap: 64 },
  rolesIntro: { gap: space.xl },
  tabs: {
    flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'flex-start', gap: space.xs, padding: space.xs,
    backgroundColor: colors.background, borderRadius: radius.pill,
  },
  tab: { minHeight: layout.touchTarget, paddingHorizontal: 20, borderRadius: radius.pill, justifyContent: 'center', cursor: 'pointer' },
  tabSelected: { backgroundColor: colors.primaryPill, boxShadow: shadow.sm },
  tabHover: { backgroundColor: colors.line },
  tabText: { fontSize: 15, fontWeight: '700', color: colors.ink },
  roleCard: { gap: space.md, padding: 28 },
  roleTitle: { fontSize: 22, fontWeight: '800', color: colors.ink },
  points: { gap: space.md, marginTop: space.xs },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  pointCheck: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  pointText: { flex: 1, fontSize: 15, lineHeight: 24, color: colors.ink },

  faq: { maxWidth: 760, width: '100%', alignSelf: 'center' },
  faqList: { gap: space.md },
  faqItem: { padding: 0, borderRadius: radius.card },
  faqQuestion: {
    minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md,
    paddingHorizontal: space.xl, paddingVertical: space.md, cursor: 'pointer',
  },
  faqQ: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.ink },
  faqA: { fontSize: 15, lineHeight: 24, color: colors.muted, paddingHorizontal: space.xl, paddingBottom: space.xl },

  closing: {
    backgroundColor: pastel.lavender.bg, borderRadius: radius.panel, padding: space.xxl, gap: space.xl, boxShadow: shadow.pastelCard,
  },
  closingWide: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 48 },
  closingText: { gap: space.sm },
  closingTitle: { color: colors.ink, fontWeight: '800', letterSpacing: -0.5 },
  closingLead: { color: colors.muted, fontSize: 16, lineHeight: 24 },
  closingButton: { alignSelf: 'flex-start', paddingHorizontal: 32, minHeight: 50 },
  closingButtonWide: { alignSelf: 'center' },
});
