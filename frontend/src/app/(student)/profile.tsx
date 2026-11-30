import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Switch, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { MyProfile } from '@/api/types';
import { useSession } from '@/auth/session';
import { AvatarPicker } from '@/components/avatar-picker';
import { Button } from '@/components/button';
import { Screen, useScreenScrollTo } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { Banner, Chip, ChipRow, Panel, Skeleton, Txt } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, space } from '@/theme/tokens';

type Section = 'profile' | 'interests' | 'security';

const SECTIONS: { key: Section; label: string }[] = [
  { key: 'profile', label: 'Profile' },
  { key: 'interests', label: 'Interests and visibility' },
  { key: 'security', label: 'Security' },
];

const DATA_STORE = 'We could not reach the database. Try again.';
const chars = (t: string) => [...t].length;

/**
 * ST-08 My Profile. Wide screens show all three parts and the pills scroll to them; phones show one part at a
 * time (spec section 0). ?section=interests opens Interests (from the locked chat room and Peer Matching).
 */
export default function ProfileScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  const initial: Section = params.section === 'interests' || params.section === 'security' ? params.section : 'profile';
  const [section, setSection] = useState<Section>(initial);
  const s = useScale();
  const bp = useBreakpoint();
  const phone = bp === 'phone';
  const twoColumns = bp === 'desktop';
  const scrollTo = useScreenScrollTo();
  const { data: saved, loading, reload } = useLoad<MyProfile>('/api/student/profile');
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const current = profile ?? saved ?? null;

  // where each part sits in the page body, for the pills on wide screens
  const pos = useRef<Record<string, number>>({});
  const offsetOf = (key: Section) => {
    const p = pos.current;
    const col = twoColumns && key !== 'profile' ? p.right ?? 0 : twoColumns ? p.left ?? 0 : 0;
    return (p.columns ?? 0) + col + (p[key] ?? 0);
  };
  const go = (key: Section) => {
    setSection(key);
    if (!phone) scrollTo(offsetOf(key));
  };

  // opened with ?section=: scroll there once the page has its layout
  const scrolled = useRef(false);
  useEffect(() => {
    if (phone || scrolled.current || !current || initial === 'profile') return;
    scrolled.current = true;
    const t = setTimeout(() => scrollTo(offsetOf(initial)), 350);
    return () => clearTimeout(t);
  });

  if (loading && !current) {
    return (
      <Screen title="My Profile" subtitle="Student ID and email cannot be changed.">
        <Skeleton height={44} style={{ width: 360, maxWidth: '100%' }} />
        <Skeleton height={300} />
      </Screen>
    );
  }
  if (!current) return null;

  const onSaved = (p: MyProfile) => {
    setProfile(p);
    reload();
  };
  const profilePart = (
    <View onLayout={(e) => { pos.current.profile = e.nativeEvent.layout.y; }} style={{ gap: s(space.lg) }}>
      <AvatarPicker />
      <ProfileCard profile={current} onSaved={onSaved} />
    </View>
  );
  const interestsPart = (
    <View onLayout={(e) => { pos.current.interests = e.nativeEvent.layout.y; }}>
      <InterestsCard profile={current} onSaved={onSaved} />
    </View>
  );
  const securityPart = (
    <View onLayout={(e) => { pos.current.security = e.nativeEvent.layout.y; }}>
      <SecurityCard />
    </View>
  );

  return (
    <Screen title="My Profile" subtitle="Student ID and email cannot be changed.">
      <ChipRow label="Profile sections">
        {SECTIONS.map((x) => (
          <Chip key={x.key} label={x.label} selected={section === x.key} onPress={() => go(x.key)} />
        ))}
      </ChipRow>
      {phone ? (
        <>
          {section === 'profile' && profilePart}
          {section === 'interests' && interestsPart}
          {section === 'security' && securityPart}
        </>
      ) : twoColumns ? (
        <View onLayout={(e) => { pos.current.columns = e.nativeEvent.layout.y; }} style={[styles.columns, { gap: s(space.lg) }]}>
          <View onLayout={(e) => { pos.current.left = e.nativeEvent.layout.y; }} style={styles.col}>{profilePart}</View>
          <View onLayout={(e) => { pos.current.right = e.nativeEvent.layout.y; }} style={[styles.col, { gap: s(space.lg) }]}>
            {interestsPart}
            {securityPart}
          </View>
        </View>
      ) : (
        <View onLayout={(e) => { pos.current.columns = e.nativeEvent.layout.y; }} style={{ gap: s(space.lg) }}>
          {profilePart}
          {interestsPart}
          {securityPart}
        </View>
      )}
    </Screen>
  );
}

/** PUT /profile sends the whole form; each card saves its own fields plus the other card's saved values. */
async function saveProfile(p: MyProfile, patch: Partial<Pick<MyProfile, 'displayName' | 'bio' | 'interests' | 'visibleInMatching'>>) {
  return api<MyProfile>('PUT', '/api/student/profile', {
    displayName: patch.displayName ?? p.displayName,
    bio: patch.bio ?? p.bio ?? '',
    interests: patch.interests ?? p.interests,
    visibleInMatching: patch.visibleInMatching ?? p.visibleInMatching,
  });
}

function useSaver() {
  const handle = useApiErrorHandler();
  return (e: unknown): { message: string; field?: string } => {
    if (isOutage(e)) return { message: DATA_STORE };
    if (handle(e)) return { message: '' };
    return e instanceof ApiError ? { message: e.message, field: e.field } : { message: DATA_STORE };
  };
}

function ProfileCard({ profile, onSaved }: { profile: MyProfile; onSaved: (p: MyProfile) => void }) {
  const s = useScale();
  const { updateSession } = useSession();
  const toError = useSaver();
  const [name, setName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? '');
  const [errors, setErrors] = useState<{ displayName?: string; bio?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function save() {
    setDone(false);
    const local: typeof errors = {};
    if (!name.trim() || chars(name.trim()) > 30) local.displayName = 'Display name must be 1 to 30 characters';
    if (chars(bio) > 150) local.bio = 'Bio must be 150 characters or fewer';
    setErrors(local);
    if (local.displayName || local.bio) return;
    setBusy(true);
    try {
      const p = await saveProfile(profile, { displayName: name.trim(), bio });
      updateSession({ displayName: p.displayName });
      setName(p.displayName);
      setBio(p.bio ?? '');
      setDone(true);
      onSaved(p);
    } catch (e) {
      const err = toError(e);
      if (err.field === 'displayName' || err.field === 'bio') setErrors({ [err.field]: err.message });
      else if (err.message) setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Profile">
      <View style={{ gap: s(4) }}>
        <ReadOnly label="Name" value={profile.fullName} />
        <ReadOnly label="Student ID" value={profile.userId} />
        <ReadOnly label="Email" value={profile.email} />
      </View>
      <TextField
        label="Display name (1-30)"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setDone(false);
        }}
        error={errors.displayName}
        counter={{ count: chars(name.trim()), max: 30 }}
        autoComplete="nickname"
      />
      <TextField
        label="Bio (max 150)"
        value={bio}
        onChangeText={(t) => {
          setBio(t);
          setDone(false);
        }}
        error={errors.bio}
        counter={{ count: chars(bio), max: 150 }}
        multiline
        placeholder="Short bio here..."
      />
      {!!errors.form && <Banner text={errors.form} />}
      {done && <Banner tone="info" text="Profile saved." />}
      <Button label="Save changes" onPress={save} busy={busy} style={styles.left} />
    </Panel>
  );
}

function InterestsCard({ profile, onSaved }: { profile: MyProfile; onSaved: (p: MyProfile) => void }) {
  const s = useScale();
  const toError = useSaver();
  const [picked, setPicked] = useState<string[]>(profile.interests);
  const [visible, setVisible] = useState(profile.visibleInMatching);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const toggle = (i: string) => {
    setDone(false);
    setError(null);
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  };

  async function save() {
    setDone(false);
    if (picked.length === 0) {
      setError('Pick at least one interest.');
      return;
    }
    setBusy(true);
    try {
      const p = await saveProfile(profile, { interests: picked, visibleInMatching: visible });
      setPicked(p.interests);
      setVisible(p.visibleInMatching);
      setDone(true);
      onSaved(p);
    } catch (e) {
      const err = toError(e);
      if (err.message) setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Interests" tone="lavender">
      <ChipRow label="Interests">
        {profile.allInterests.map((i) => (
          <Chip key={i} label={i} multi selected={picked.includes(i)} onPress={() => toggle(i)} />
        ))}
      </ChipRow>
      {!!error && <Txt v="label" role="alert" color={colors.danger}>{error}</Txt>}
      <Txt v="small">Changing interests updates your matches and rooms.</Txt>
      <View style={[styles.switchRow, { gap: s(12) }]}>
        <Switch
          value={visible}
          onValueChange={(v) => {
            setVisible(v);
            setDone(false);
          }}
          accessibilityLabel="Show me in Peer Matching"
          trackColor={{ false: colors.line, true: colors.primary }}
          thumbColor={colors.white}
          {...({ activeThumbColor: colors.white } as object)}
        />
        <Txt v="label">Show me in Peer Matching</Txt>
      </View>
      {done && <Banner tone="info" text="Interests saved." />}
      <Button label="Save" onPress={save} busy={busy} style={styles.left} />
    </Panel>
  );
}

function SecurityCard() {
  const toError = useSaver();
  const [currentPw, setCurrentPw] = useState('');
  const [next, setNext] = useState('');
  const [errors, setErrors] = useState<{ currentPassword?: string; newPassword?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function update() {
    setDone(false);
    if (next.length < 8) {
      setErrors({ newPassword: 'Password must be at least 8 characters' });
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await api('POST', '/api/student/profile/password', { currentPassword: currentPw, newPassword: next });
      setCurrentPw('');
      setNext('');
      setDone(true);
    } catch (e) {
      const err = toError(e);
      if (err.field === 'currentPassword') setErrors({ currentPassword: err.message });
      else if (err.field === 'newPassword' || (e instanceof ApiError && e.code === 'INVALID_PASSWORD')) setErrors({ newPassword: err.message });
      else if (err.message) setErrors({ form: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Security">
      <TextField
        label="Current password"
        password
        value={currentPw}
        onChangeText={setCurrentPw}
        error={errors.currentPassword}
        autoComplete="current-password"
      />
      <TextField
        label="New password (8+)"
        password
        value={next}
        onChangeText={setNext}
        error={errors.newPassword}
        autoComplete="new-password"
      />
      {!!errors.form && <Banner text={errors.form} />}
      {done && <Banner tone="info" text="Password updated." />}
      <Button label="Update password" onPress={update} busy={busy} style={styles.left} />
    </Panel>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.readOnly}>
      <Txt v="small" style={{ width: 92 }}>{label}</Txt>
      <Txt v="label" style={{ flex: 1 }}>{value}</Txt>
    </View>
  );
}

const styles = createStyles({
  columns: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flex: 1, minWidth: 0 },
  left: { alignSelf: 'flex-start' },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  readOnly: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
});
