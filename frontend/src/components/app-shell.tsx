import { router, usePathname, type Href } from 'expo-router';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react-native';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Role, Session } from '@/api/types';
import { useSession } from '@/auth/session';
import { roleLabel } from '@/auth/session-core';
import { useBreakpoint, type Breakpoint } from '@/hooks/use-breakpoint';
import { useScale } from '@/hooks/use-scale';
import { useUnreadCount } from '@/hooks/use-unread-count';
import { activeItem, bottomBarItems, hasNotifications, navItemsFor, type NavItem } from '@/nav/items';
import { colors, createStyles, layout, radius, shadow, space } from '@/theme/tokens';

import { Avatar } from './avatar';
import { transition, useHover } from './hover';
import { Icon3D, LineIcon, NavIcon } from './icon';
import { Logo, LogoMark } from './logo';
import { useReducedMotion } from './motion';

/**
 * The signed-in frame. Desktop and tablet: a light lavender floating sidebar (248 px expanded, 92 px minimized;
 * tablet starts minimized, desktop expanded) with the avatar card on top, and the bell + avatar at the top right
 * of each screen. Phone: a light top bar (logo, bell, avatar) and a floating white bottom bar with the first four
 * items and an expand button that opens all items over a dimmed screen.
 */

/** The bell + avatar a ScreenHeader shows next to the title on desktop and tablet (null on phone). */
const HeaderActionsContext = createContext<ReactNode>(null);
export const useHeaderActions = () => useContext(HeaderActionsContext);

/** Bottom padding phone screens need so the floating bar never covers content. */
const BottomInsetContext = createContext(0);
export const useShellBottomInset = () => useContext(BottomInsetContext);

/** My Profile of the signed-in role (where the avatar is chosen). */
function profileHref(role: Role): string {
  return navItemsFor(role).find((i) => i.key === 'profile')?.href ?? '/';
}

export function AppShell({ children }: { children: ReactNode }) {
  const { session, signOut } = useSession();
  const pathname = usePathname();
  const breakpoint = useBreakpoint();
  const unread = useUnreadCount();
  // Tablet starts minimized and desktop expanded; a Minimize/Expand choice holds until the window crosses
  // a breakpoint. The phone menu is open only for the page it was opened on, so navigating closes it.
  const [toggle, setToggle] = useState<{ breakpoint: Breakpoint; expanded: boolean } | null>(null);
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const expanded = toggle?.breakpoint === breakpoint ? toggle.expanded : breakpoint === 'desktop';
  const menuOpen = breakpoint === 'phone' && menuPath === pathname;
  const setMenuOpen = (open: boolean) => setMenuPath(open ? pathname : null);
  const insets = useSafeAreaInsets();
  const sc = useScale();

  if (!session) {
    return null;
  }
  const role = session.role;
  const logout = async () => {
    await signOut();
    router.replace('/login');
  };
  const go = (href: string) => router.navigate(href as Href);
  const notifications = navItemsFor(role).find((i) => i.badge);
  const onNotifications = !!notifications && pathname.startsWith(notifications.href);
  const avatar = (size: number) => (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="My Profile"
      onPress={() => go(profileHref(role))}
      style={styles.avatarLink}>
      <Avatar name={session.displayName} avatarId={session.avatarId} enabled={session.avatarEnabled} size={size} />
    </Pressable>
  );

  if (breakpoint === 'phone') {
    const bottomInset = layout.bottomBarHeight + space.lg * 2 + insets.bottom;
    return (
      <View style={styles.phoneRoot}>
        <SafeAreaView edges={['top']} style={styles.topBarSafe}>
          <View style={styles.topBar}>
            <Logo size={20} />
            <View style={styles.topBarRight}>
              {hasNotifications(role) && notifications && (
                <BellButton count={unread} active={onNotifications} onPress={() => go(notifications.href)} compact />
              )}
              {avatar(40)}
            </View>
          </View>
        </SafeAreaView>
        <BottomInsetContext.Provider value={bottomInset}>
          <HeaderActionsContext.Provider value={null}>
            <View style={styles.phoneContent}>{children}</View>
          </HeaderActionsContext.Provider>
        </BottomInsetContext.Provider>
        <BottomBar role={role} pathname={pathname} onNavigate={go} onExpand={() => setMenuOpen(true)} bottom={insets.bottom} />
        <PhoneMenu
          visible={menuOpen}
          session={session}
          pathname={pathname}
          unread={unread}
          onNavigate={go}
          onClose={() => setMenuOpen(false)}
          onLogout={logout}
          bottom={insets.bottom}
        />
      </View>
    );
  }

  const actions = (
    <View style={[styles.headerActions, { gap: sc(space.md) }]}>
      {hasNotifications(role) && notifications && (
        <BellButton count={unread} active={onNotifications} onPress={() => go(notifications.href)} />
      )}
      {avatar(sc(44))}
    </View>
  );

  return (
    <SafeAreaView style={styles.wideRoot} edges={['top', 'bottom', 'left', 'right']}>
      <Sidebar
        session={session}
        expanded={expanded}
        pathname={pathname}
        unread={unread}
        onToggle={() => setToggle({ breakpoint, expanded: !expanded })}
        onNavigate={go}
        onLogout={logout}
      />
      <HeaderActionsContext.Provider value={actions}>
        <View style={styles.wideContent}>{children}</View>
      </HeaderActionsContext.Provider>
    </SafeAreaView>
  );
}

// ---------------------------------------------------------------- shared pieces

function BellButton({ count, active, onPress, compact = false }: { count: number; active: boolean; onPress: () => void; compact?: boolean }) {
  const reduced = useReducedMotion();
  const sc = useScale();
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Notifications, ${count} unread`}
      onPress={onPress}
      {...hoverProps}
      style={[
        styles.bell,
        !compact && { minHeight: sc(layout.touchTarget), minWidth: sc(layout.touchTarget), paddingHorizontal: sc(14) },
        compact && styles.bellCompact,
        transition(reduced),
        active ? styles.bellActive : hovered && styles.bellHover,
      ]}>
      <Icon3D name="notifications" size={compact ? 26 : sc(26)} />
      {!compact && count > 0 && <Text style={[styles.bellCount, { fontSize: sc(15) }]}>{count}</Text>}
      {compact && count > 0 && (
        <View style={styles.bellDot}>
          <Text style={styles.bellDotText}>{count > 99 ? '99+' : count}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** Avatar, name and role: the top of the sidebar and of the phone menu. */
function ProfileCard({ session, onPress, size }: { session: Session; onPress: () => void; size?: number }) {
  const reduced = useReducedMotion();
  const sc = useScale();
  const { hovered, hoverProps } = useHover();
  const profileSize = sc(156);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${session.displayName}, ${roleLabel[session.role]}. Open My Profile`}
      onPress={onPress}
      {...hoverProps}
      style={styles.profileCard}>
      <View style={[transition(reduced, 'transform'), hovered && !reduced && styles.profileCardHover]}>
        <Avatar
          name={session.displayName}
          avatarId={session.avatarId}
          enabled={session.avatarEnabled}
          size={size ?? profileSize}
          shape="square"
        />
      </View>
      <Text numberOfLines={1} style={[styles.profileName, { fontSize: sc(18), marginTop: sc(space.md) }]}>
        {session.displayName}
      </Text>
      <Text numberOfLines={1} style={[styles.profileRole, { fontSize: sc(14) }]}>
        {roleLabel[session.role]}
      </Text>
    </Pressable>
  );
}

// ---------------------------------------------------------------- sidebar (tablet, desktop)

function Sidebar({
  session, expanded, pathname, unread, onToggle, onNavigate, onLogout,
}: {
  session: Session;
  expanded: boolean;
  pathname: string;
  unread: number;
  onToggle: () => void;
  onNavigate: (href: string) => void;
  onLogout: () => void;
}) {
  const role = session.role;
  const active = activeItem(role, pathname);
  const sc = useScale();
  const { height } = useWindowDimensions();
  // The avatar square takes what the window height leaves after the menu, so every item stays visible
  // without scrolling: 156 px (scaled) on tall screens, down to 72 px on short laptop screens.
  // measured layout: logo area, name + role, each menu row, divider, Logout + Minimize, outer margins
  const used =
    sc(80) + sc(55) + space.lg + navItemsFor(role).length * sc(54) + 25 + 2 * sc(49) + sc(24) + 2 * layout.outerMargin;
  const room = height - used;
  const profileSize = Math.max(72, Math.min(sc(156), room));
  return (
    <View
      accessibilityRole="menu"
      style={[
        styles.sidebar,
        { width: sc(expanded ? layout.sidebarExpanded : layout.sidebarMinimized), paddingVertical: sc(space.xl) },
      ]}>
      <View style={styles.sidebarTop}>
        {expanded ? <Logo size={sc(22)} /> : <LogoMark size={sc(34)} />}
      </View>
      {expanded ? (
        <ProfileCard session={session} size={profileSize} onPress={() => onNavigate(profileHref(role))} />
      ) : (
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="My Profile"
          onPress={() => onNavigate(profileHref(role))}
          style={styles.miniAvatar}>
          <Avatar name={session.displayName} avatarId={session.avatarId} enabled={session.avatarEnabled} size={sc(56)} shape="square" />
        </Pressable>
      )}
      {/* Minimized: a plain list, so the hover names can show outside the panel (a scroll view would clip them). */}
      <NavList expanded={expanded}>
        {navItemsFor(role).map((item) => (
          <SidebarRow
            key={item.key}
            label={item.label}
            iconName={item.icon}
            expanded={expanded}
            active={active?.key === item.key}
            badge={item.badge ? unread : 0}
            onPress={() => onNavigate(item.href)}
          />
        ))}
      </NavList>
      <View style={styles.divider} />
      <SidebarRow label="Logout" iconName="logout" expanded={expanded} onPress={onLogout} />
      <SidebarRow
        label={expanded ? 'Minimize' : 'Expand'}
        icon={expanded ? ChevronLeft : ChevronRight}
        expanded={expanded}
        onPress={onToggle}
      />
    </View>
  );
}

function NavList({ expanded, children }: { expanded: boolean; children: ReactNode }) {
  if (!expanded) {
    return <View style={[styles.navList, styles.navScroll]}>{children}</View>;
  }
  return (
    <ScrollView contentContainerStyle={styles.navList} showsVerticalScrollIndicator={false} style={styles.navScroll}>
      {children}
    </ScrollView>
  );
}

function SidebarRow({
  label, iconName, icon, expanded, active = false, badge = 0, onPress,
}: {
  label: string;
  iconName?: NavItem['icon'];
  icon?: typeof ChevronLeft;
  expanded: boolean;
  active?: boolean;
  badge?: number;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  const sc = useScale();
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityLabel={badge > 0 ? `${label}, ${badge} unread` : label}
      accessibilityState={{ selected: active }}
      aria-current={active ? 'page' : undefined}
      onPress={onPress}
      {...hoverProps}
      style={({ pressed }) => [
        styles.row,
        { minHeight: sc(layout.touchTarget), gap: sc(space.md), paddingVertical: sc(10) },
        expanded && { paddingHorizontal: sc(space.md) },
        !expanded && styles.rowMini,
        transition(reduced),
        active && styles.rowActive,
        !active && (hovered || pressed) && styles.rowHover,
        !active && hovered && !reduced && expanded && { transform: [{ translateX: 3 }] },
      ]}>
      <View>
        {iconName ? <NavIcon name={iconName} size={sc(30)} /> : icon ? <LineIcon icon={icon} color={colors.ink} size={sc(layout.iconSize)} /> : null}
        {!expanded && badge > 0 && (
          <View style={styles.miniBadge}>
            <Text style={styles.miniBadgeText}>{badge > 99 ? '99+' : badge}</Text>
          </View>
        )}
      </View>
      {expanded && (
        <Text numberOfLines={2} style={[styles.rowLabel, { fontSize: sc(15), lineHeight: sc(20) }, active && styles.rowLabelActive]}>
          {label}
        </Text>
      )}
      {expanded && badge > 0 && (
        <View style={[styles.badge, { minWidth: sc(24), height: sc(24), borderRadius: sc(12) }]}>
          <Text style={[styles.badgeText, { fontSize: sc(13) }]}>{badge > 99 ? '99+' : badge}</Text>
        </View>
      )}
      {/* minimized: the name appears on hover */}
      {!expanded && hovered && Platform.OS === 'web' && (
        <View pointerEvents="none" style={styles.tooltip}>
          <Text style={styles.tooltipText}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------- phone

function BottomBar({
  role, pathname, onNavigate, onExpand, bottom,
}: {
  role: Role;
  pathname: string;
  onNavigate: (href: string) => void;
  onExpand: () => void;
  bottom: number;
}) {
  const active = activeItem(role, pathname);
  return (
    <View style={[styles.bottomBar, { bottom: space.lg + bottom }]} accessibilityRole="tablist">
      {bottomBarItems(role).map((item) => {
        const on = active?.key === item.key;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: on }}
            aria-selected={on}
            onPress={() => onNavigate(item.href)}
            style={[styles.barButton, on && styles.barButtonActive]}>
            <NavIcon name={item.icon} />
          </Pressable>
        );
      })}
      <Pressable accessibilityRole="button" accessibilityLabel="Expand menu" onPress={onExpand} style={styles.barButton}>
        <LineIcon icon={ChevronUp} color={colors.ink} />
      </Pressable>
    </View>
  );
}

/** The expanded bottom bar: the avatar card and every item with its label; tapping the dimmed area closes it. */
function PhoneMenu({
  visible, session, pathname, unread, onNavigate, onClose, onLogout, bottom,
}: {
  visible: boolean;
  session: Session;
  pathname: string;
  unread: number;
  onNavigate: (href: string) => void;
  onClose: () => void;
  onLogout: () => void;
  bottom: number;
}) {
  const role = session.role;
  const active = activeItem(role, pathname);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close menu" style={styles.dim} onPress={onClose} />
      <View style={[styles.sheet, { bottom: space.lg + bottom }]}>
        <ScrollView contentContainerStyle={styles.sheetList}>
          <ProfileCard session={session} size={120} onPress={() => onNavigate(profileHref(role))} />
          {navItemsFor(role).map((item: NavItem) => (
            <SidebarRow
              key={item.key}
              label={item.label}
              iconName={item.icon}
              expanded
              active={active?.key === item.key}
              badge={item.badge ? unread : 0}
              onPress={() => onNavigate(item.href)}
            />
          ))}
          <SidebarRow label="Logout" iconName="logout" expanded onPress={onLogout} />
        </ScrollView>
        <View style={styles.divider} />
        <SidebarRow label="Collapse menu" icon={ChevronDown} expanded onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = createStyles({
  // wide
  wideRoot: { flex: 1, flexDirection: 'row', backgroundColor: colors.background },
  wideContent: { flex: 1, minWidth: 0 },
  sidebar: {
    margin: layout.outerMargin,
    marginRight: 0,
    backgroundColor: colors.sidebar,
    borderRadius: radius.panel,
    paddingVertical: space.xl,
    paddingHorizontal: space.md,
    zIndex: 10,
    boxShadow: shadow.clay,
  },
  sidebarTop: { alignItems: 'center', marginBottom: space.lg, minHeight: 28, justifyContent: 'center' },
  avatarLink: { borderRadius: radius.pill },
  profileCard: { alignItems: 'center', gap: 2, marginBottom: space.lg, cursor: 'pointer' },
  profileCardHover: { transform: [{ translateY: -3 }, { scale: 1.02 }] },
  profileName: { fontSize: 18, fontWeight: '800', color: colors.ink, maxWidth: '100%', marginTop: space.md },
  profileRole: { fontSize: 14, fontWeight: '600', color: colors.muted, maxWidth: '100%' },
  miniAvatar: { alignSelf: 'center', marginBottom: space.lg },
  navScroll: { flexGrow: 1, overflow: 'visible' },
  navList: { gap: 4 },
  row: {
    minHeight: layout.touchTarget,
    borderRadius: radius.item,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: 10,
    cursor: 'pointer',
  },
  rowMini: { justifyContent: 'center', paddingHorizontal: 0 },
  rowActive: {
    backgroundColor: colors.primaryPill,
    boxShadow: 'inset 0px 1px 0px rgba(255, 255, 255, 0.7), 0px 6px 16px rgba(123, 97, 209, 0.18)',
  },
  rowLabelActive: { fontWeight: '800' },
  rowHover: { backgroundColor: colors.primarySoft },
  rowLabel: { flex: 1, color: colors.ink, fontSize: 15, fontWeight: '700' },
  badge: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  miniBadge: { position: 'absolute', top: -8, right: -12, minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  miniBadgeText: { color: colors.white, fontSize: 11, fontWeight: '800' },
  tooltip: { position: 'absolute', left: '100%', marginLeft: 14, backgroundColor: colors.ink, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, boxShadow: shadow.md },
  tooltipText: { color: colors.white, fontSize: 14, fontWeight: '700', whiteSpace: 'nowrap' } as object,
  divider: { height: 1, backgroundColor: colors.line, marginVertical: space.md },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  bell: {
    minHeight: layout.touchTarget,
    minWidth: layout.touchTarget,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
    backgroundColor: colors.surface,
    boxShadow: shadow.clay,
    cursor: 'pointer',
  },
  bellCompact: { width: layout.touchTarget, paddingHorizontal: 0 },
  bellHover: { backgroundColor: colors.primarySoft },
  bellActive: { backgroundColor: colors.primaryPill },
  bellCount: { fontSize: 15, fontWeight: '800', color: colors.ink },
  bellDot: { position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderWidth: 2, borderColor: colors.white },
  bellDotText: { color: colors.white, fontSize: 10, fontWeight: '800' },
  // phone
  phoneRoot: { flex: 1, backgroundColor: colors.background },
  topBarSafe: { backgroundColor: colors.background },
  topBar: { minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg },
  topBarRight: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  phoneContent: { flex: 1 },
  bottomBar: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    height: layout.bottomBarHeight,
    borderRadius: radius.panel,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: space.sm,
    boxShadow: shadow.lg,
  },
  barButton: { width: 48, height: 48, borderRadius: radius.item, alignItems: 'center', justifyContent: 'center' },
  barButtonActive: { backgroundColor: colors.primaryPill },
  dim: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.overlay },
  sheet: {
    position: 'absolute',
    left: space.lg,
    right: space.lg,
    maxHeight: '75%',
    backgroundColor: colors.sidebar,
    borderRadius: radius.panel,
    padding: space.md,
    boxShadow: shadow.lg,
  },
  sheetList: { gap: 2 },
});
