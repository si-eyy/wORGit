import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { MemberView, Payment, StaffOrgRow } from '@/api/types';
import { useSession } from '@/auth/session';
import { Button } from '@/components/button';
import { DataTable } from '@/components/data-table';
import { OrgPicker } from '@/components/org-picker';
import { Screen } from '@/components/screen';
import { SelectDialog } from '@/components/select-dialog';
import { TextField } from '@/components/text-field';
import { Banner, EmptyState, Panel, Pill, Skeleton, Txt } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { shortDate } from '@/lib/format';
import { isIsoDate, parseAmount, peso, staffCan, staffSubtitle, todayManila } from '@/lib/staff';
import { colors, createStyles, layout, radius, space } from '@/theme/tokens';

const DATA_STORE = 'We could not reach the database. Try again.';

/**
 * AD-07 Payments (p31, p43): records only, no online payment. System Administrator and Facilitator get the
 * record form and "Mark paid"; Advisers read only.
 */
export default function PaymentsScreen() {
  const { session } = useSession();
  const params = useLocalSearchParams<{ org?: string }>();
  const s = useScale();
  const handle = useApiErrorHandler();
  const role = session?.role ?? 'FACULTY_ADVISER';
  const can = staffCan(role);
  const orgs = useLoad<StaffOrgRow[]>('/api/admin/organizations');
  const orgList = orgs.data ?? [];
  // one organization: it is always the one; several: the filter (empty = all of them)
  const org = params.org ?? (orgList.length === 1 ? orgList[0].orgId : '');
  const list = useLoad<Payment[]>(`/api/admin/payments${org ? `?orgId=${encodeURIComponent(org)}` : ''}`);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function markPaid(p: Payment) {
    setBusy(p.paymentId);
    setNotice(null);
    setError(null);
    try {
      await api('POST', `/api/admin/payments/${p.paymentId}/mark-paid`);
      setNotice(`${p.studentName}'s fee for ${p.organizationName} is marked paid.`);
    } catch (e) {
      if (isOutage(e)) setError(DATA_STORE);
      else if (!handle(e)) setError(e instanceof ApiError ? e.message : DATA_STORE);
    } finally {
      setBusy(null);
      list.reload();
    }
  }

  const items = list.data ?? [];
  const selectedOrg = orgList.find((o) => o.orgId === org);

  return (
    <Screen title="Payments" subtitle={staffSubtitle('payments', role)}>
      {can.viewOnly && <Pill label="View only" tone="plain" />}
      {!!error && <Banner text={error} onClose={() => setError(null)} />}
      {!!notice && <Banner tone="info" text={notice} onClose={() => setNotice(null)} />}
      {orgList.length > 1 && (
        <OrgPicker
          organizations={orgList.map((o) => ({ orgId: o.orgId, name: o.name }))}
          value={org}
          allowAll
          onChange={(v) => router.setParams({ org: v || undefined })}
        />
      )}
      {can.recordPayments && (
        <RecordForm
          key={org}
          org={selectedOrg}
          onRecorded={(text) => {
            setNotice(text);
            list.reload();
          }}
        />
      )}
      <Panel style={{ paddingVertical: s(12) }}>
        {list.loading && !list.data ? (
          <Skeleton height={160} />
        ) : items.length === 0 ? (
          <EmptyState text="No payment records yet." />
        ) : (
          <DataTable
            rows={items}
            rowKey={(p) => p.paymentId}
            rowLabel={(p) => `${p.studentName}, ${p.organizationName}, ${peso(p.amount)} pesos, ${p.datePaid ? shortDate(p.datePaid) : 'no date'}, ${p.status === 'PAID' ? 'paid' : 'unpaid'}`}
            columns={[
              { key: 'member', label: 'Member', flex: 2.4, title: true, render: (p) => p.studentName },
              ...(!org ? [{ key: 'org', label: 'Organization', flex: 2.4, render: (p: Payment) => p.organizationName }] : []),
              { key: 'amount', label: 'Amount', flex: 1.2, render: (p) => peso(p.amount) },
              { key: 'date', label: 'Date', flex: 1.2, render: (p) => (p.datePaid ? shortDate(p.datePaid) : '-') },
              { key: 'status', label: 'Status', flex: 1.2, render: (p) => <Pill label={p.status === 'PAID' ? 'Paid' : 'Unpaid'} tone={p.status === 'PAID' ? 'good' : 'bad'} /> },
            ]}
            actions={can.recordPayments ? (p) => (p.status === 'UNPAID' ? <Button size="small" label="Mark paid" variant="outline" onPress={() => markPaid(p)} busy={busy === p.paymentId} /> : null) : undefined}
          />
        )}
      </Panel>
    </Screen>
  );
}

/**
 * Member / Amount / Date / Record (p31). Settles the member's unpaid record or adds a paid one (backend).
 * Needs one organization: with "All organizations" selected it asks to choose one first.
 */
function RecordForm({ org, onRecorded }: { org?: StaffOrgRow; onRecorded: (text: string) => void }) {
  const s = useScale();
  const wide = useBreakpoint() !== 'phone';
  const handle = useApiErrorHandler();
  const members = useLoad<MemberView[]>(org ? `/api/admin/organizations/${org.orgId}/members` : null);
  const [member, setMember] = useState<MemberView | null>(null);
  const [picking, setPicking] = useState(false);
  const [amount, setAmount] = useState(org && org.membershipFee > 0 ? peso(org.membershipFee).replace(/,/g, '') : '');
  const [date, setDate] = useState(todayManila());
  const [errors, setErrors] = useState<{ studentId?: string; amount?: string; date?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  if (!org) {
    return (
      <Panel>
        <Txt v="small">Choose an organization above to record a payment.</Txt>
      </Panel>
    );
  }

  async function record() {
    const e: typeof errors = {};
    if (!member) e.studentId = 'Choose a member.';
    const value = parseAmount(amount);
    if (value === null || value <= 0) e.amount = 'Amount must be greater than 0.';
    if (!isIsoDate(date)) e.date = 'Use the date format YYYY-MM-DD, for example 2026-10-30.';
    setErrors(e);
    if (Object.keys(e).length || !member || value === null) return;
    setBusy(true);
    try {
      await api('POST', '/api/admin/payments/record', { orgId: org!.orgId, studentId: member.studentId, amount: value, date: date.trim() });
      onRecorded(`Recorded ${peso(value)} from ${member.fullName} for ${org!.name}.`);
      setMember(null);
    } catch (err) {
      if (isOutage(err)) setErrors({ form: DATA_STORE });
      else if (!handle(err)) {
        const f = err instanceof ApiError ? err.field : undefined;
        const m = err instanceof ApiError ? err.message : DATA_STORE;
        setErrors(f === 'studentId' || f === 'amount' ? { [f]: m } : { form: m });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title={`Record a payment for ${org.name}`}>
      <View style={[wide && styles.row, { gap: s(space.md) }]}>
        <View style={[wide && { flex: 2 }, { gap: 6 }]}>
          <Txt v="label">Member</Txt>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={member ? `Member: ${member.fullName}. Change` : 'Choose a member'}
            onPress={() => setPicking(true)}
            style={[styles.pick, !!errors.studentId && styles.pickError, { minHeight: s(48), paddingHorizontal: s(14), borderRadius: s(radius.item) }]}>
            <Txt v="body" color={member ? colors.ink : colors.faint} numberOfLines={1}>
              {member ? `${member.fullName} · ${member.studentId}` : 'Choose a member'}
            </Txt>
          </Pressable>
          {!!errors.studentId && <Txt v="small" role="alert" color={colors.danger}>{errors.studentId}</Txt>}
        </View>
        <View style={wide && { flex: 1 }}>
          <TextField label="Amount" value={amount} onChangeText={setAmount} error={errors.amount} keyboardType="decimal-pad" inputMode="decimal" placeholder="100.00" />
        </View>
        <View style={wide && { flex: 1.2 }}>
          <TextField label="Date" value={date} onChangeText={setDate} error={errors.date} placeholder="YYYY-MM-DD" autoCapitalize="none" />
        </View>
        <View style={[wide && styles.buttonCell]}>
          <Button label="Record" onPress={record} busy={busy} />
        </View>
      </View>
      {!!errors.form && <Banner text={errors.form} />}
      <SelectDialog
        visible={picking}
        title="Choose a member"
        searchable
        emptyText="This organization has no members yet."
        options={(members.data ?? []).map((m) => ({ value: m.studentId, label: m.fullName, hint: `${m.studentId} · ${m.feeStatus === 'UNPAID' ? 'Unpaid' : m.feeStatus === 'PAID' ? 'Paid' : 'No fee'}` }))}
        value={member?.studentId}
        onSelect={(id) => {
          setMember((members.data ?? []).find((m) => m.studentId === id) ?? null);
          setPicking(false);
          setErrors((e) => ({ ...e, studentId: undefined }));
        }}
        onClose={() => setPicking(false)}
      />
    </Panel>
  );
}

const styles = createStyles({
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  buttonCell: { paddingTop: 26 },
  pick: { justifyContent: 'center', backgroundColor: colors.background, borderWidth: 1.5, borderColor: colors.line, minHeight: layout.touchTarget, cursor: 'pointer' },
  pickError: { borderColor: colors.danger },
});
