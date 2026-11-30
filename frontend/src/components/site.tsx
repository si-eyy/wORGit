import { router, type Href } from 'expo-router';
import { Menu, X } from 'lucide-react-native';
import {
  createContext, useCallback, useContext, useMemo, useRef, useState, type ComponentRef, type ReactNode,
} from 'react';
import {
  Pressable, ScrollView, Text, useWindowDimensions, View, type LayoutChangeEvent,
  type NativeScrollEvent, type NativeSyntheticEvent, type StyleProp, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSession } from '@/auth/session';
import { colors, createStyles, layout, radius, shadow, site, space } from '@/theme/tokens';

import { Container } from './container';
import { transition, useHover } from './hover';
import { Icon3D, LineIcon } from './icon';
import { Logo } from './logo';
import { FadeIn, useReducedMotion } from './motion';

/** A header or footer link: scrolls to a section of this page, or opens another page. */
export interface SiteLink {
  label: string;
  section?: string;
  href?: Href;
}

interface SiteScroll {
  register: (id: string, y: number) => void;
  scrollTo: (id: string) => void;
}

const ScrollContext = createContext<SiteScroll>({ register: () => {}, scrollTo: () => {} });

/** Scroll to one of the page's sections (used by buttons such as "See how it works"). */
export function useScrollTo() {
  return useContext(ScrollContext).scrollTo;
}

/** A full-width band of the website. `id` makes it a target for header links. */
export function Section({
  id, children, style, tone = 'plain',
}: {
  id?: string;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  tone?: 'plain' | 'white' | 'navy';
}) {
  const { register } = useContext(ScrollContext);
  const { width } = useWindowDimensions();
  const vertical = width >= 1024 ? 96 : width >= 640 ? 72 : 56;
  const onLayout = id ? (e: LayoutChangeEvent) => register(id, e.nativeEvent.layout.y) : undefined;
  return (
    <View
      nativeID={id}
      onLayout={onLayout}
      style={[{ paddingVertical: vertical }, tone === 'white' && styles.toneWhite, tone === 'navy' && styles.toneNavy, style]}>
      <Container>{children}</Container>
    </View>
  );
}

/**
 * The public website frame: sticky header (raises a shadow once you scroll), the page, and a footer.
 * `compact` is the frame of Log in, Forgot password and the SYS pages (no section links, small footer);
 * `centered` centers the page content vertically.
 */
export function SitePage({
  children, links = [], compact = false, centered = false, showLogIn = true,
}: {
  children: ReactNode;
  links?: SiteLink[];
  compact?: boolean;
  centered?: boolean;
  /** False on the Log in page itself. */
  showLogIn?: boolean;
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const sections = useRef(new Map<string, number>());
  const reduced = useReducedMotion();
  const [raised, setRaised] = useState(false);

  const scroll = useMemo<SiteScroll>(
    () => ({
      register: (id, y) => sections.current.set(id, y),
      scrollTo: (id) => {
        const y = sections.current.get(id);
        if (y !== undefined) {
          scrollRef.current?.scrollTo({ y: Math.max(0, y - space.sm), animated: !reduced });
        }
      },
    }),
    [reduced],
  );

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = e.nativeEvent.contentOffset.y > 4;
    setRaised((prev) => (prev === next ? prev : next));
  }, []);

  return (
    <ScrollContext.Provider value={scroll}>
      <SafeAreaView edges={['top', 'left', 'right']} style={styles.page}>
        <SiteHeader links={links} raised={raised} compact={compact} showLogIn={showLogIn} />
        <ScrollView
          ref={scrollRef}
          onScroll={onScroll}
          scrollEventThrottle={32}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled">
          <View style={[styles.main, centered && styles.mainCentered]}>
            {centered ? (
              <Container style={styles.centeredContainer}>
                <FadeIn>{children}</FadeIn>
              </Container>
            ) : (
              children
            )}
          </View>
          <SiteFooter links={links} compact={compact} />
        </ScrollView>
      </SafeAreaView>
    </ScrollContext.Provider>
  );
}

function SiteHeader({ links, raised, compact, showLogIn }: { links: SiteLink[]; raised: boolean; compact: boolean; showLogIn: boolean }) {
  const { width } = useWindowDimensions();
  const { session } = useSession();
  const { scrollTo } = useContext(ScrollContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const reduced = useReducedMotion();
  const folded = width < site.headerCollapse;
  const showMenu = folded && links.length > 0;

  const open = (link: SiteLink) => {
    setMenuOpen(false);
    if (link.section) {
      scrollTo(link.section);
    } else if (link.href) {
      router.push(link.href);
    }
  };
  const logIn = () => {
    setMenuOpen(false);
    router.push('/login');
  };

  return (
    <View style={[styles.header, transition(reduced, 'box-shadow'), (raised || menuOpen) && styles.headerRaised]}>
      <Container style={styles.headerRow}>
        <Pressable accessibilityRole="link" accessibilityLabel="wORGit home" onPress={() => router.push('/')} style={styles.logoLink}>
          <Logo size={24} />
        </Pressable>

        {!folded && links.length > 0 && (
          <View role="navigation" style={styles.navLinks}>
            {links.map((link) => (
              <NavLink key={link.label} label={link.label} onPress={() => open(link)} />
            ))}
          </View>
        )}

        <View style={styles.headerEnd}>
          {!session && (!compact || showLogIn) && <LogInIcon onPress={logIn} />}
          {showMenu && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={menuOpen ? 'Close menu' : 'Open menu'}
              accessibilityState={{ expanded: menuOpen }}
              onPress={() => setMenuOpen((o) => !o)}
              style={styles.menuButton}>
              <LineIcon icon={menuOpen ? X : Menu} />
            </Pressable>
          )}
        </View>
      </Container>

      {showMenu && menuOpen && (
        <FadeIn distance={-8} style={styles.menu}>
          <Container style={styles.menuInner}>
            {links.map((link) => (
              <Pressable key={link.label} accessibilityRole="link" onPress={() => open(link)} style={styles.menuItem}>
                <Text style={styles.menuText}>{link.label}</Text>
              </Pressable>
            ))}
          </Container>
        </FadeIn>
      )}
    </View>
  );
}

/** Log in, shown as your profile icon (a round clay button); the name is read out and shown on hover. */
function LogInIcon({ onPress }: { onPress: () => void }) {
  const { hovered, hoverProps } = useHover();
  const reduced = useReducedMotion();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Log in"
      // web tooltip
      {...({ title: 'Log in' } as object)}
      onPress={onPress}
      {...hoverProps}
      style={[styles.logInIcon, transition(reduced), hovered && styles.logInIconHover, hovered && !reduced && styles.logInIconLift]}>
      <Icon3D name="profile" size={32} />
    </Pressable>
  );
}

function NavLink({ label, onPress }: { label: string; onPress: () => void }) {
  const { hovered, hoverProps } = useHover();
  const reduced = useReducedMotion();
  return (
    <Pressable accessibilityRole="link" onPress={onPress} {...hoverProps} style={styles.navLink}>
      <Text style={[styles.navText, hovered && { color: colors.primary }]}>{label}</Text>
      <View style={[styles.underline, transition(reduced, 'transform'), { transform: [{ scaleX: hovered ? 1 : 0 }] }]} />
    </Pressable>
  );
}

function SiteFooter({ links, compact }: { links: SiteLink[]; compact: boolean }) {
  const { scrollTo } = useContext(ScrollContext);
  const { width } = useWindowDimensions();
  const year = new Date().getFullYear();
  if (compact) {
    return (
      <View style={styles.footerCompact}>
        <Container style={styles.footerCompactRow}>
          <Text style={styles.footerSmallDark}>© {year} wORGit · Batangas State University</Text>
          <Text style={styles.footerSmallDark}>Campus-only accounts</Text>
        </Container>
      </View>
    );
  }
  const wide = width >= 760;
  return (
    <View style={styles.footer}>
      <Container style={[styles.footerTop, wide && styles.footerTopWide]}>
        <View style={[styles.footerBrand, wide && { flex: 1 }]}>
          <Logo onRed size={24} />
          <Text style={styles.footerText}>
            Organizations, peers and engagement for Batangas State University, in one campus-only space.
          </Text>
        </View>
        <View style={styles.footerLinks}>
          <Text style={styles.footerHeading}>Explore</Text>
          {links.map((link) => (
            <Pressable key={link.label} accessibilityRole="link" onPress={() => link.section && scrollTo(link.section)} style={styles.footerLink}>
              <Text style={styles.footerLinkText}>{link.label}</Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.footerLinks}>
          <Text style={styles.footerHeading}>Account</Text>
          <Pressable accessibilityRole="link" onPress={() => router.push('/login')} style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Log in</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => router.push('/forgot-password')} style={styles.footerLink}>
            <Text style={styles.footerLinkText}>Forgot password</Text>
          </Pressable>
        </View>
      </Container>
      <Container style={styles.footerBottom}>
        <Text style={styles.footerSmall}>© {year} wORGit · Batangas State University</Text>
      </Container>
    </View>
  );
}

const styles = createStyles({
  page: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  main: { flexGrow: 1 },
  mainCentered: { justifyContent: 'center', paddingVertical: space.xxl },
  centeredContainer: { alignItems: 'stretch' },
  toneWhite: { backgroundColor: colors.surface },
  toneNavy: { backgroundColor: colors.ink },

  header: { backgroundColor: colors.background, zIndex: 10, borderBottomWidth: 1, borderBottomColor: 'transparent' },
  headerRaised: { backgroundColor: colors.white, boxShadow: shadow.header },
  headerRow: { minHeight: site.headerHeight, flexDirection: 'row', alignItems: 'center', gap: space.lg },
  logoLink: { minHeight: layout.touchTarget, justifyContent: 'center' },
  navLinks: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: space.xs },
  navLink: { minHeight: layout.touchTarget, paddingHorizontal: space.md, justifyContent: 'center', cursor: 'pointer' },
  navText: { fontSize: 15, fontWeight: '600', color: colors.ink },
  underline: { position: 'absolute', left: space.md, right: space.md, bottom: 8, height: 2, borderRadius: 1, backgroundColor: colors.primary },
  headerEnd: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: space.sm },
  logInIcon: {
    width: layout.touchTarget + 2,
    height: layout.touchTarget + 2,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    boxShadow: shadow.sm,
    cursor: 'pointer',
  },
  logInIconHover: { backgroundColor: colors.primarySoft, boxShadow: shadow.md },
  logInIconLift: { transform: [{ translateY: -2 }] },
  menuButton: { width: layout.touchTarget, height: layout.touchTarget, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, boxShadow: shadow.sm },
  menu: { borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.white },
  menuInner: { paddingVertical: space.md, gap: space.xs },
  menuItem: { minHeight: layout.touchTarget + 4, justifyContent: 'center', borderRadius: radius.item, paddingHorizontal: space.md },
  menuText: { fontSize: 16, fontWeight: '600', color: colors.ink },

  footer: { backgroundColor: colors.ink, paddingTop: 56 },
  footerTop: { gap: space.xl, paddingBottom: space.xxl },
  footerTopWide: { flexDirection: 'row', gap: 56 },
  footerBrand: { gap: space.md, maxWidth: 420 },
  footerText: { fontSize: 15, lineHeight: 23, color: colors.line },
  footerLinks: { gap: 2, minWidth: 160 },
  footerHeading: { fontSize: 14, fontWeight: '700', color: colors.white, marginBottom: space.xs, letterSpacing: 0.4 },
  footerLink: { minHeight: 36, justifyContent: 'center', alignSelf: 'flex-start', cursor: 'pointer' },
  footerLinkText: { fontSize: 15, color: colors.line },
  footerBottom: { borderTopWidth: 1, borderTopColor: 'rgba(231, 224, 242, 0.18)', paddingVertical: space.lg },
  footerSmall: { fontSize: 14, color: colors.line },
  footerCompact: { paddingVertical: space.lg },
  footerCompactRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: space.sm },
  footerSmallDark: { fontSize: 14, color: colors.muted },
});
