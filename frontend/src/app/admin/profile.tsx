import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { AdminProfile, Role } from '@/api/types';
import { useSession } from '@/auth/session';
import { AvatarPicker } from '@/components/avatar-picker';
import { Button } from '@/components/button';
import { PasswordCard } from '@/components/password-card';
import { Screen } from '@/components/screen';
import { TextField } from '@/components/text-field';
import { Banner, Chip, ChipRow, Panel, Skeleton, Txt } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, radius, space } from '@/theme/tokens';

const DATA_STORE = 'We could not reach the database. Try again.';
const chars = (t: string) => [...t].length;

/** The Role field of p37 ("Faculty Adviser"). */
const ROLE_NAME: Record<Role, string> = {
  STUDENT: 'Student',
  SYSTEM_ADMINISTRATOR: 'System Administrator',
  ORGANIZATION_FACILITATOR: 'Organization Facilitator',
  FACULTY_ADVISER: 'Faculty Adviser',
};

/**
 * AD-12 My Profile (p37): tabs Profile / Security. Admin ID, Role and Managed organizations are read-only;
 * only the display name can change. Facilitators and Advisers also choose an avatar here (the System
 * Administrator has none). ?section=security opens Security.
 */
export default function AdminProfileScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  const section = params.section === 'security' ? 'security' : 'profile';
  const s = useScale();
  const wide = useBreakpoint() === 'desktop';
  const { session } = useSession();
  const { data, loading } = useLoad<AdminProfile>('/api/admin/profile');
  const [saved, setSaved] = useState<AdminProfile | null>(null);
  const profile = saved ?? data ?? null;
  const avatar = !!session?.avatarEnabled;
  const two = wide && avatar;

  return (
    <Screen title="My Profile" subtitle="Role and organizations are read-only.">
      <ChipRow label="Profile sections">
        <Chip label="Profile" selected={section === 'profile'} onPress={() => router.setParams({ section: undefined })} />
        <Chip label="Security" selected={section === 'security'} onPress={() => router.setParams({ section: 'security' })} />
      </ChipRow>
      {section === 'security' ? (
        <View style={[styles.narrow, { maxWidth: s(560) }]}>
          <PasswordCard path="/api/admin/profile/password" />
        </View>
      ) : loading && !profile ? (
        <Skeleton height={380} style={{ maxWidth: 560 }} />
      ) : profile ? (
        <View style={[two && styles.columns, { gap: s(space.lg) }]}>
          <View style={[two ? styles.col : styles.narrow, !two && { maxWidth: s(560) }]}>
            <ProfileCard profile={profile} onSaved={setSaved} />
          </View>
          {avatar && (
            <View style={two ? styles.col : [styles.narrow, { maxWidth: s(560) }]}>
              <AvatarPicker />
            </View>
          )}
        </View>
      ) : null}
    </Screen>
  );
}

function ProfileCard({ profile, onSaved }: { profile: AdminProfile; onSaved: (p: AdminProfile) => void }) {
  const s = useScale();
  const handle = useApiErrorHandler();
  const { updateSession } = useSession();
  const [name, setName] = useState(profile.displayName);
  const [error, setError] = useState<{ displayName?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const managed = profile.allOrganizations
    ? 'All organizations'
    : profile.managedOrganizations.length
      ? profile.managedOrganizations.map((o) => o.name).join(', ')
      : 'None';

  async function save() {
    setDone(false);
    const trimmed = name.trim();
    if (!trimmed || chars(trimmed) > 30) {
      setError({ displayName: 'Display name must be 1 to 30 characters' });
      return;
    }
    setError({});
    setBusy(true);
    try {
      const p = await api<AdminProfile>('PUT', '/api/admin/profile', { displayName: trimmed });
      updateSession({ displayName: p.displayName });
      setName(p.displayName);
      setDone(true);
      onSaved(p);
    } catch (e) {
      if (isOutage(e)) setError({ form: DATA_STORE });
      else if (!handle(e)) {
        const message = e instanceof ApiError ? e.message : DATA_STORE;
        setError(e instanceof ApiError && e.field === 'displayName' ? { displayName: message } : { form: message });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Profile">
      <View style={{ gap: s(space.md) }}>
        <ReadOnlyField label="Admin ID" value={profile.userId} />
        <ReadOnlyField label="Role" value={ROLE_NAME[profile.role] ?? profile.role} />
        <ReadOnlyField label="Managed organizations" value={managed} />
      </View>
      <TextField
        label="Display name"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setDone(false);
          setError({});
        }}
        error={error.displayName}
        counter={{ count: chars(name.trim()), max: 30 }}
        autoComplete="nickname"
      />
      {!!error.form && <Banner text={error.form} />}
      {done && <Banner tone="info" text="Profile saved." />}
      <Button label="Save" onPress={save} busy={busy} style={styles.left} />
    </Panel>
  );
}

/** A greyed field that cannot be edited (p37). */
function ReadOnlyField({ label, value }: { label: string; value: string }) {
  const s = useScale();
  return (
    <View style={{ gap: 6 }} accessible accessibilityLabel={`${label}: ${value}. Read-only`}>
      <Txt v="label">{label}</Txt>
      <View style={[styles.readOnly, { minHeight: s(46), paddingHorizontal: s(14), paddingVertical: s(10), borderRadius: s(radius.item) }]}>
        <Txt v="body" color={colors.muted}>{value}</Txt>
      </View>
    </View>
  );
}

const styles = createStyles({
  columns: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flex: 1, minWidth: 0 },
  narrow: { width: '100%' },
  left: { alignSelf: 'flex-start' },
  readOnly: { justifyContent: 'center', backgroundColor: colors.sidebar, borderWidth: 1.5, borderColor: colors.line },
});
