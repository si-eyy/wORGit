import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import type { FeeStatus, OrgDetail } from '@/api/types';
import { Button } from '@/components/button';
import { LineIcon } from '@/components/icon';
import { OrgArt, OrgLogo } from '@/components/org-card';
import { Screen } from '@/components/screen';
import { Banner, ConfirmDialog, EmptyState, Panel, Pill, Skeleton, TextLink, Txt, type PillTone } from '@/components/ui';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { useLoad } from '@/hooks/use-load';
import { useMembershipActions } from '@/hooks/use-membership-actions';
import { useScale } from '@/hooks/use-scale';
import { members, shortDate } from '@/lib/format';
import { colors, createStyles, radius, space } from '@/theme/tokens';

const fee: Record<FeeStatus, { label: string; tone: PillTone }> = {
  PAID: { label: 'Paid', tone: 'good' },
  UNPAID: { label: 'Unpaid', tone: 'bad' },
  NONE: { label: 'No fee', tone: 'plain' },
};

/** ST-03 Organization detail (Wireframes v2): cover, logo, chips, About, Contact and links, events, membership. */
export default function OrganizationDetailScreen() {
  const { orgId } = useLocalSearchParams<{ orgId: string }>();
  const s = useScale();
  const desktop = useBreakpoint() === 'desktop';
  const { data: org, loading, reload } = useLoad<OrgDetail>(orgId ? `/api/student/organizations/${orgId}` : null);
  const actions = useMembershipActions(reload);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const back = (
    <Pressable accessibilityRole="link" onPress={() => (router.canGoBack() ? router.back() : router.replace('/organizations'))} hitSlop={8} style={styles.back}>
      <LineIcon icon={ChevronLeft} color={colors.primaryDeep} size={s(20)} />
      <Txt v="label" color={colors.primaryDeep}>Organizations</Txt>
    </Pressable>
  );

  if (loading && !org) {
    return (
      <Screen title="Organization">
        {back}
        <Skeleton height={200} />
        <Skeleton height={160} />
      </Screen>
    );
  }
  if (!org) return null;

  const membership = (
    <MembershipCard
      org={org}
      busy={actions.busy?.orgId === org.orgId}
      onAction={(action) => (action === 'leave' ? setConfirmLeave(true) : actions.run(org.orgId, org.name, action))}
    />
  );

  const about = (
    <Panel title="About">
      <Txt v="body" color={org.description ? colors.ink : colors.muted}>
        {org.description || 'No description yet.'}
      </Txt>
    </Panel>
  );

  const contact = (
    <Panel title="Contact and links">
      {!org.contactEmail && !org.contactPhone && org.socialLinks.length === 0 ? (
        <Txt v="body" color={colors.muted}>No contact details yet.</Txt>
      ) : (
        <View style={{ gap: s(space.md) }}>
          {!!org.contactEmail && (
            <View style={styles.contactLine}>
              <Txt v="label">Email:</Txt>
              <TextLink label={org.contactEmail} onPress={() => Linking.openURL(`mailto:${org.contactEmail}`)} />
            </View>
          )}
          {!!org.contactPhone && (
            <View style={styles.contactLine}>
              <Txt v="label">Phone:</Txt>
              <TextLink label={org.contactPhone} onPress={() => Linking.openURL(`tel:${org.contactPhone}`)} />
            </View>
          )}
          {org.socialLinks.length > 0 && (
            <View style={[styles.wrapRow, { gap: s(space.sm) }]}>
              {org.socialLinks.map((l) => (
                <Button key={`${l.platform}-${l.url}`} label={l.platform} variant="outline" onPress={() => Linking.openURL(l.url)} accessibilityHint={`Opens ${l.url}`} />
              ))}
            </View>
          )}
        </View>
      )}
    </Panel>
  );

  const events = (
    <Panel title="Upcoming events" style={{ paddingBottom: s(12) }}>
      {org.upcomingEvents.length === 0 ? (
        <EmptyState text="No upcoming events." />
      ) : (
        <View>
          <View style={[styles.tr, styles.trLine, { paddingVertical: s(8) }]}>
            <Txt v="tiny" style={styles.colTitle}>Event</Txt>
            <Txt v="tiny" style={styles.colDate}>Date</Txt>
          </View>
          {org.upcomingEvents.map((e, i) => (
            <View key={e.eventId} style={[styles.tr, { paddingVertical: s(12) }, i < org.upcomingEvents.length - 1 && styles.trLine]}>
              <Txt v="body" style={styles.colTitle}>{e.title}</Txt>
              <Txt v="body" style={styles.colDate}>{shortDate(e.eventDate)}</Txt>
            </View>
          ))}
        </View>
      )}
    </Panel>
  );

  return (
    <Screen title={org.name} subtitle={`${org.category} · ${members(org.memberCount)}`}>
      {back}
      {!!actions.error && <Banner text={actions.error} onClose={actions.clear} />}
      {!!actions.notice && <Banner tone="info" text={actions.notice} onClose={actions.clear} />}

      <View>
        <OrgArt orgId={org.orgId} name={org.name} coverPhotoUrl={org.coverPhotoUrl} height={s(desktop ? 190 : 150)} rounded={s(radius.card)} showInitials={false} />
        <View style={[styles.identity, { marginTop: -s(40), paddingHorizontal: s(20), gap: s(space.lg) }]}>
          <View style={[styles.logoRing, { padding: s(5), borderRadius: s(60) }]}>
            <OrgLogo orgId={org.orgId} name={org.name} logoUrl={org.logoUrl} size={s(84)} />
          </View>
          <View style={[styles.wrapRow, { gap: s(space.sm), paddingBottom: s(6), flex: 1 }]}>
            {org.interests.map((i) => (
              <Pill key={i} label={i} tone="info" />
            ))}
          </View>
        </View>
      </View>

      {desktop ? (
        <View style={[styles.columns, { gap: s(space.lg) }]}>
          <View style={[styles.main, { gap: s(space.lg) }]}>
            {about}
            {contact}
            {events}
          </View>
          <View style={styles.side}>{membership}</View>
        </View>
      ) : (
        <>
          {about}
          {contact}
          {membership}
          {events}
        </>
      )}

      <ConfirmDialog
        visible={confirmLeave}
        title={`Leave ${org.name}?`}
        message="Your messages, payments, event participation and certificates are kept. You can join again later."
        confirmLabel="Leave organization"
        busy={actions.busy?.action === 'leave'}
        onCancel={() => setConfirmLeave(false)}
        onConfirm={async () => {
          await actions.run(org.orgId, org.name, 'leave');
          setConfirmLeave(false);
        }}
      />
    </Screen>
  );
}

/** "Your membership" for members; Join, Apply or Pending for everyone else (ASSUMED, not wireframed). */
function MembershipCard({ org, busy, onAction }: { org: OrgDetail; busy: boolean; onAction: (a: 'join' | 'apply' | 'leave') => void }) {
  const s = useScale();
  const m = org.membership;
  if (m.state === 'JOINED') {
    const f = fee[m.feeStatus ?? 'NONE'];
    return (
      <Panel title="Your membership" tone="lavender">
        <View style={[styles.wrapRow, { gap: s(space.sm) }]}>
          <Pill label="Member" tone="info" />
        </View>
        <View style={[styles.contactLine, { gap: s(space.sm) }]}>
          <Txt v="label">Fee:</Txt>
          <Pill label={f.label} tone={f.tone} />
        </View>
        <View style={{ gap: s(space.md) }}>
          {!!m.roomId && <Button label="Open organization room" onPress={() => router.push(`/chats?room=${m.roomId}`)} />}
          <Button label="Leave organization" variant="outline" onPress={() => onAction('leave')} disabled={busy} />
        </View>
      </Panel>
    );
  }
  return (
    <Panel title="Join this organization" tone="lavender">
      {m.state === 'JOIN' && (
        <>
          <Txt v="body">Anyone can join. You become a member right away.</Txt>
          <Button label="Join" onPress={() => onAction('join')} busy={busy} />
        </>
      )}
      {m.state === 'APPLY' && (
        <>
          <Pill label="Approval required" tone="pending" />
          <Txt v="body">{"A facilitator reviews your application. You'll get a notification when it is decided."}</Txt>
          <Button label="Apply" onPress={() => onAction('apply')} busy={busy} />
        </>
      )}
      {m.state === 'PENDING' && (
        <>
          <Pill label="Pending" tone="pending" />
          <Txt v="body">Your application is waiting for approval.</Txt>
          <TextLink label="See My applications" onPress={() => router.push('/organizations?tab=applications')} />
        </>
      )}
    </Panel>
  );
}

const styles = createStyles({
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 32, cursor: 'pointer' },
  identity: { flexDirection: 'row', alignItems: 'flex-end', flexWrap: 'wrap' },
  logoRing: { backgroundColor: colors.surface, boxShadow: '0px 6px 16px rgba(76, 58, 140, 0.14)' },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' },
  contactLine: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm },
  columns: { flexDirection: 'row', alignItems: 'flex-start' },
  main: { flex: 2, minWidth: 0 },
  side: { flex: 1, minWidth: 0 },
  tr: { flexDirection: 'row', gap: space.md },
  trLine: { borderBottomWidth: 1, borderBottomColor: colors.line },
  colTitle: { flex: 2, minWidth: 0 },
  colDate: { flex: 1 },
});
