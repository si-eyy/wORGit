import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import type { StudentSummary } from '@/api/types';
import { useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, radius, shadow, space } from '@/theme/tokens';

import { Avatar } from './avatar';
import { Button } from './button';
import { Grid } from './grid';
import { FadeIn } from './motion';
import { StatTile } from './stat-tile';
import { Banner, Pill, Skeleton, Txt } from './ui';

/** The read-only summary of one student (AD-05 p29): name, ID, View only, five numbers, interests. */
export function SummaryCard({ summary, compact = false }: { summary: StudentSummary; compact?: boolean }) {
  const s = useScale();
  const { width } = useWindowDimensions();
  const st = summary.stats;
  const rate = st.participationRate === undefined || st.participationRate === null ? '-' : `${st.participationRate}%`;
  const tiles = [
    { tone: 'pink' as const, icon: 'organizations' as const, value: st.organizations, label: 'Orgs' },
    { tone: 'cream' as const, icon: 'chats' as const, value: st.messages, label: 'Messages' },
    { tone: 'mint' as const, icon: 'peers' as const, value: st.peers, label: 'Peers' },
    { tone: 'lavender' as const, icon: 'engagementScore' as const, value: st.score, label: 'Score' },
    { tone: 'sky' as const, icon: 'eventsAttended' as const, value: rate, label: 'Participation' },
  ];
  const rows = compact || width < 720;
  return (
    <View style={{ gap: s(space.lg) }}>
      <View style={[styles.head, { gap: s(14) }]}>
        <Avatar name={summary.fullName} enabled={false} size={s(48)} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt v="h3">{summary.fullName}</Txt>
          <Txt v="small">
            {summary.studentId}
            {summary.displayName !== summary.fullName ? ` · "${summary.displayName}"` : ''}
          </Txt>
        </View>
        <Pill label="View only" tone="plain" />
      </View>
      {rows ? (
        <View style={{ gap: s(space.sm) }}>
          {tiles.map((t) => (
            <StatTile key={t.label} {...t} row />
          ))}
        </View>
      ) : (
        <Grid columns={width >= 1280 ? 5 : 3} gap={s(space.md)}>
          {tiles.map((t) => (
            <StatTile key={t.label} {...t} small />
          ))}
        </Grid>
      )}
      <View style={[styles.wrap, { gap: s(6) }]}>
        {summary.interests.map((i) => (
          <Pill key={i} label={i} tone="info" />
        ))}
      </View>
    </View>
  );
}

/** "Summary" buttons on AD-04 and AD-06: the same card in a dialog (Facilitators have no AD-05 page). */
export function SummaryDialog({ studentId, onClose }: { studentId: string | null; onClose: () => void }) {
  const s = useScale();
  const { data, error, loading, reload } = useLoad<StudentSummary>(
    studentId ? `/api/admin/students/${encodeURIComponent(studentId)}/summary` : null,
    { inline: true },
  );
  if (!studentId) return null;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.dim}>
        <Pressable accessible={false} onPress={() => {}} style={[styles.dialogWrap, { maxWidth: s(560) }]}>
          <FadeIn distance={10}>
            <View role="dialog" aria-modal accessibilityLabel="Student summary" style={[styles.dialog, { padding: s(24), gap: s(space.lg) }]}>
              <Txt v="h2" accessibilityRole="header">Student summary</Txt>
              <ScrollView style={{ maxHeight: s(520) }}>
                {loading && !data ? (
                  <Skeleton height={260} />
                ) : data ? (
                  <SummaryCard summary={data} compact />
                ) : error ? (
                  <Banner text="We could not reach the database. Try again." onRetry={reload} />
                ) : null}
              </ScrollView>
              <Button label="Close" variant="outline" onPress={onClose} style={{ alignSelf: 'flex-end' }} />
            </View>
          </FadeIn>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = createStyles({
  head: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  dim: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  dialogWrap: { width: '100%', cursor: 'auto' },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.panel, boxShadow: shadow.lg },
});
