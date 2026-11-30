import {
  Bell, CalendarDays, ChartColumn, ClipboardList, House, LayoutGrid, LogOut, MessageSquare, ShieldCheck, User,
  UserSearch, Users, Wallet, type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Image, Pressable, View, type ImageSourcePropType } from 'react-native';

import type { IconName } from '@/nav/items';
import { colors, layout, radius } from '@/theme/tokens';

/**
 * Your 3D clay icons (assets/icons, from "wORGit - avatar and icons"). Navigation, the header bell and the
 * cards use these; Dashboard has no 3D icon yet, so it gets a lavender clay tile with a line icon instead.
 */
export const icons3d = {
  organizations: require('../../assets/icons/organizations.png'),
  peers: require('../../assets/icons/peers.png'),
  chats: require('../../assets/icons/chats.png'),
  notifications: require('../../assets/icons/notifications.png'),
  profile: require('../../assets/icons/profile.png'),
  report: require('../../assets/icons/report.png'),
  logout: require('../../assets/icons/logout.png'),
  studentSummary: require('../../assets/icons/student-summary.png'),
  applications: require('../../assets/icons/applications.png'),
  payments: require('../../assets/icons/payments.png'),
  events: require('../../assets/icons/events.png'),
  moderation: require('../../assets/icons/moderation.png'),
  achievements: require('../../assets/icons/achievements.png'),
  certificates: require('../../assets/icons/certificates.png'),
  eventsAttended: require('../../assets/icons/events-attended.png'),
  engagementScore: require('../../assets/icons/engagement-score.png'),
  locked: require('../../assets/icons/locked.png'),
  delete: require('../../assets/icons/delete.png'),
} satisfies Record<string, ImageSourcePropType>;

export type Icon3DName = keyof typeof icons3d;

const navArt: Partial<Record<IconName, Icon3DName>> = {
  house: 'organizations',
  people: 'peers',
  chat: 'chats',
  bell: 'notifications',
  person: 'profile',
  chart: 'report',
  logout: 'logout',
  personSearch: 'studentSummary',
  clipboard: 'applications',
  wallet: 'payments',
  calendar: 'events',
  moderation: 'moderation',
};

/** Line versions (spec section 10): used where no 3D icon exists and for small UI glyphs. */
const lineIcons: Record<IconName, LucideIcon> = {
  grid: LayoutGrid,
  house: House,
  people: Users,
  chat: MessageSquare,
  bell: Bell,
  person: User,
  chart: ChartColumn,
  logout: LogOut,
  personSearch: UserSearch,
  clipboard: ClipboardList,
  wallet: Wallet,
  calendar: CalendarDays,
  moderation: ShieldCheck,
};

/**
 * A round button that is only a 3D icon (Remove on AD-02 and AD-04). danger (the default) sits on a soft red
 * disc with a red glow, so a destructive action stands out; the glow deepens on hover. label is what screen
 * readers say and the web tooltip shows; the touch area is 44 px.
 */
export function IconButton({
  name, label, onPress, size = 30, tone = 'danger',
}: {
  name: Icon3DName;
  label: string;
  onPress: () => void;
  size?: number;
  tone?: 'danger' | 'plain';
}) {
  const [hovered, setHovered] = useState(false);
  const box = Math.max(layout.touchTarget, size + 14);
  const danger = tone === 'danger';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      {...({ title: label } as object)}
      onPress={onPress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        { width: box, height: box, borderRadius: box / 2, alignItems: 'center', justifyContent: 'center', cursor: 'pointer' } as object,
        danger && {
          backgroundColor: hovered || pressed ? '#F9C9D5' : '#FBD9E2',
          borderWidth: 2,
          borderColor: 'rgba(184, 48, 76, 0.55)',
          boxShadow: hovered || pressed
            ? '0px 8px 18px rgba(184, 48, 76, 0.45)'
            : '0px 4px 12px rgba(184, 48, 76, 0.32)',
        },
        !danger && (hovered || pressed) && { backgroundColor: colors.primarySoft },
        pressed && { transform: [{ scale: 0.96 }] },
      ]}>
      <Icon3D name={name} size={size} />
    </Pressable>
  );
}

/** A 3D icon (decorative: the text next to it carries the meaning). */
export function Icon3D({ name, size = 32 }: { name: Icon3DName; size?: number }) {
  return (
    <Image
      source={icons3d[name]}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessibilityIgnoresInvertColors
      accessible={false}
    />
  );
}

/** Navigation icon: the 3D art when there is one, else a lavender clay tile with the line icon. */
export function NavIcon({ name, size = 30 }: { name: IconName; color?: string; size?: number }) {
  const art = navArt[name];
  if (art) {
    return <Icon3D name={art} size={size} />;
  }
  const Icon = lineIcons[name];
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius.item / 2 + 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: 'inset 0px 1px 0px rgba(255, 255, 255, 0.9), 0px 2px 4px rgba(76, 58, 140, 0.15)',
      }}>
      <Icon color={colors.primary} size={size * 0.6} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </View>
  );
}

/** Any lucide icon with the app's stroke settings. */
export function LineIcon({ icon: Icon, color = colors.ink, size = layout.iconSize }: { icon: LucideIcon; color?: string; size?: number }) {
  return <Icon color={color} size={size} strokeWidth={layout.iconStroke} strokeLinecap="round" strokeLinejoin="round" />;
}
