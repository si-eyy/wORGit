import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Search, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { FeeStatus, MemberView, Organization, RemovalReason } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { DataTable } from '@/components/data-table';
import { IconButton, LineIcon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { SummaryDialog } from '@/components/student-summary';
import { TextField } from '@/components/text-field';
import { Banner, Chip, ChipRow, ConfirmDialog, EmptyState, Panel, Pill, Skeleton, Txt, type PillTone } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { shortDate } from '@/lib/format';
import { staffCan } from '@/lib/staff';
import { colors, createStyles, layout, radius, shadow, space } from '@/theme/tokens';

const FEE: Record<FeeStatus, { label: string; tone: PillTone }> = {
  PAID: { label: 'Paid', tone: 'good' },
  UNPAID: { label: 'Unpaid', tone: 'bad' },
  NONE: { label: 'No fee', tone: 'plain' },
};
const DATA_STORE = 'We could not reach the database. Try again.';

/** The optional reasons (decision of 30 Nov); the student sees the label in their notification. */
const REASONS: { value: RemovalReason | null; label: string }[] = [
  { value: null, label: 'No reason' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'LEFT_UNIVERSITY', label: 'Left the university' },
  { value: 'ASKED_TO_LEAVE', label: 'Asked to leave' },
  { value: 'UNPAID_FEE', label: 'Did not pay the fee' },
  { value: 'OTHER', label: 'Other' },
];

/** AD-04 Members (p28): search, Name / Student ID / Joined / Fee, Summary, Remove (System Administrator). */
export default function MembersScreen() {
  const { orgId } = useLocalSearchParams<{ orgId: string }>();
  const { session } = useSession();
  const s = useScale();
  const handle = useApiErrorHandler();
  const can = staffCan(session?.role ?? 'FACULTY_ADVISER');
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);
  const org = useLoad<Organization>(orgId ? `/api/admin/organizations/${orgId}` : null);
  const list = useLoad<MemberView[]>(orgId ? `/api/admin/organizations/${orgId}/members${search ? `?search=${encodeURIComponent(search)}` : ''}` : null);
  const [summaryFor, setSummaryFor] = useState<string | null>(null);
  const [removing, setRemoving] = useState<MemberView | null>(null);
  const [reason, setReason] = useState<RemovalReason | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  function openRemove(m: MemberView) {
    setDialogError(null);
    setReason(null);
    setNote('');
    setRemoving(m);
  }

  async function remove() {
    if (!removing) return;
    setBusy(true);
    setDialogError(null);
    try {
      const n = [...note.trim()].length;
      if (reason === 'OTHER' && n > 150) {
        setDialogError('Note must be 150 characters or fewer');
        return;
      }
      await api('DELETE', `/api/admin/organizations/${orgId}/members/${encodeURIComponent(removing.studentId)}`, {
        reason,
        note: reason === 'OTHER' ? note.trim() : null,
      });
      setNotice(`${removing.fullName} was removed from ${org.data?.name ?? 'the organization'}.`);
      setRemoving(null);
      list.reload();
      org.reload();
    } catch (e) {
      if (isOutage(e)) setDialogError(DATA_STORE);
      else if (!handle(e)) setDialogError(e instanceof ApiError ? e.message : DATA_STORE);
    } finally {
      setBusy(false);
    }
  }

  const members = list.data ?? [];
  return (
    <Screen title={org.data?.name ?? 'Members'} subtitle={org.data ? `Members (${org.data.memberCount})` : undefined}>
      <Pressable accessibilityRole="link" onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/organizations'))} hitSlop={8} style={styles.back}>
        <LineIcon icon={ChevronLeft} color={colors.primaryDeep} size={s(20)} />
        <Txt v="label" color={colors.primaryDeep}>Organizations</Txt>
      </Pressable>
      {!!notice && <Banner tone="info" text={notice} onClose={() => setNotice(null)} />}
      <View style={[styles.search, { minHeight: s(50), paddingHorizontal: s(18), gap: s(10) }]}>
        <Search color={colors.muted} size={s(18)} strokeWidth={layout.iconStroke} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Search member"
          placeholderTextColor={colors.faint}
          accessibilityLabel="Search member"
          style={[styles.input, { fontSize: Math.max(layout.inputFontSize, s(15)) }]}
        />
        {!!text && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} onPress={() => setText('')}>
            <X color={colors.muted} size={s(16)} strokeWidth={layout.iconStroke} />
          </Pressable>
        )}
      </View>
      <Panel style={{ paddingVertical: s(12) }}>
        {list.loading && !list.data ? (
          <Skeleton height={160} />
        ) : members.length === 0 ? (
          <EmptyState text={search ? 'No member matches your search.' : 'This organization has no members yet.'} />
        ) : (
          <DataTable
            rows={members}
            rowKey={(m) => m.studentId}
            actionsFlex={1.4}
            corner={(m) => (can.removeMember ? <IconButton name="delete" label={`Remove ${m.fullName}`} onPress={() => openRemove(m)} /> : null)}
            rowLabel={(m) => `${m.fullName}, ${m.studentId}, joined ${shortDate(m.joinedOn)}, fee ${FEE[m.feeStatus].label}`}
            columns={[
              { key: 'name', label: 'Name', flex: 2.5, title: true, render: (m) => m.fullName },
              { key: 'id', label: 'Student ID', flex: 1.5, render: (m) => m.studentId },
              { key: 'joined', label: 'Joined', flex: 1.2, render: (m) => shortDate(m.joinedOn) },
              { key: 'fee', label: 'Fee', flex: 1.2, render: (m) => <Pill {...FEE[m.feeStatus]} /> },
            ]}
            actions={(m) => (
              <>
                <Button size="small" label="Summary" variant="outline" onPress={() => setSummaryFor(m.studentId)} />
                              </>
            )}
          />
        )}
      </Panel>

      <SummaryDialog studentId={summaryFor} onClose={() => setSummaryFor(null)} />
      <ConfirmDialog
        visible={!!removing}
        title={removing ? `Remove ${removing.fullName}?` : ''}
        message={`${removing?.fullName ?? 'This student'} leaves ${org.data?.name ?? 'the organization'} and gets a notification, with the reason if you pick one. Their messages, payments, participation and certificates are kept.`}
        confirmLabel="Remove member"
        busy={busy}
        error={dialogError}
        onCancel={() => setRemoving(null)}
        onConfirm={remove}>
        <View style={{ gap: s(space.sm) }}>
          <Txt v="label">Reason (optional)</Txt>
          <View accessibilityRole="radiogroup" accessibilityLabel="Reason (optional)">
            <ChipRow label="Reason">
              {REASONS.map((r) => (
                <Chip
                  key={r.value ?? 'none'}
                  label={r.label}
                  selected={reason === r.value}
                  onPress={() => {
                    setReason(r.value);
                    setDialogError(null);
                  }}
                />
              ))}
            </ChipRow>
          </View>
          {reason === 'OTHER' && (
            <TextField
              label="Note (optional)"
              value={note}
              onChangeText={(t) => {
                setNote(t);
                setDialogError(null);
              }}
              placeholder="Why is this member removed?"
              counter={{ count: [...note.trim()].length, max: 150 }}
              multiline
            />
          )}
        </View>
      </ConfirmDialog>
    </Screen>
  );
}

const styles = createStyles({
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 32, cursor: 'pointer' },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: radius.pill, boxShadow: shadow.sm },
  input: { flex: 1, minWidth: 0, color: colors.ink, paddingVertical: 10, outlineStyle: 'none' } as object,
});
