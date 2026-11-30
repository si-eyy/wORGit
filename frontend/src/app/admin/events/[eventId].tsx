import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { CertificateView, EventDetail, EventRole, GenerationResult, ParticipantView } from '@/api/types';
import { Button } from '@/components/button';
import { DataTable } from '@/components/data-table';
import { IconButton, LineIcon } from '@/components/icon';
import { Screen } from '@/components/screen';
import { SelectDialog } from '@/components/select-dialog';
import { Banner, Chip, ChipRow, ConfirmDialog, EmptyState, Panel, Pill, Skeleton, Txt } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { longDate, shortDate } from '@/lib/format';
import { attendanceChanges, EVENT_ROLE, generationSummary, notEligibleNote } from '@/lib/events';
import { certificateHref } from '@/nav/routes';
import { colors, createStyles, pastel, radius, space } from '@/theme/tokens';

const DATA_STORE = 'We could not reach the database. Try again.';
type Tab = 'participants' | 'certificates';

/**
 * AD-11 Event detail (p35, p36, p59). Participants and attendance: add a member of the organization as
 * Organizer or Attendee, mark Yes / No and Save attendance, remove someone without a certificate.
 * Certificates: one per participant who attended (Appreciation for Organizers, Participation otherwise).
 * Delete event: up to 3 days before its date and never once certificates exist (backend rules).
 */
export default function EventDetailScreen() {
  const params = useLocalSearchParams<{ eventId: string; tab?: string; created?: string }>();
  const s = useScale();
  const phone = useBreakpoint() === 'phone';
  const handle = useApiErrorHandler();
  const path = params.eventId ? `/api/admin/events/${encodeURIComponent(params.eventId)}` : null;
  const loaded = useLoad<EventDetail>(path);
  const [override, setOverride] = useState<EventDetail | null>(null);
  const event = override ?? loaded.data ?? null;
  const [tab, setTab] = useState<Tab>(params.tab === 'certificates' ? 'certificates' : 'participants');
  // Yes / No changed on screen and not saved yet, by student ID
  const [pending, setPending] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<string | null>(params.created ? 'Event created. Add participants below.' : null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [removing, setRemoving] = useState<ParticipantView | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);

  const fail = (e: unknown, set: (m: string) => void = setError) => {
    if (isOutage(e)) set(DATA_STORE);
    else if (!handle(e)) set(e instanceof ApiError ? e.message : DATA_STORE);
  };

  async function refresh() {
    if (!path) return;
    try {
      setOverride(await api<EventDetail>('GET', path));
    } catch (e) {
      fail(e);
    }
  }

  if (!event) {
    return (
      <Screen title="Event">
        <Skeleton height={44} style={{ width: 320, maxWidth: '100%' }} />
        <Skeleton height={320} />
      </Screen>
    );
  }

  const changes = attendanceChanges(event.participants, pending);
  const dirty = changes.length > 0;
  const attendedNow = (p: ParticipantView) => (p.studentId in pending ? pending[p.studentId] : p.attended);

  function toggle(p: ParticipantView) {
    const next = !attendedNow(p);
    setNotice(null);
    setPending((old) => {
      const copy = { ...old };
      if (next === p.attended) delete copy[p.studentId];
      else copy[p.studentId] = next;
      return copy;
    });
  }

  async function saveAttendance() {
    setBusy('attendance');
    setError(null);
    setNotice(null);
    try {
      const d = await api<EventDetail>('PUT', `${path}/attendance`, { attendance: changes });
      setOverride(d);
      setPending({});
      setNotice('Attendance saved.');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function removeParticipant() {
    if (!removing) return;
    setBusy('remove');
    setDialogError(null);
    try {
      const d = await api<EventDetail>('DELETE', `${path}/participants/${encodeURIComponent(removing.studentId)}`);
      setOverride(d);
      setPending((old) => {
        const copy = { ...old };
        delete copy[removing.studentId];
        return copy;
      });
      setNotice(`${removing.fullName} was removed from ${event!.title}.`);
      setRemoving(null);
    } catch (e) {
      fail(e, setDialogError);
    } finally {
      setBusy(null);
    }
  }

  async function generateAll() {
    setBusy('all');
    setError(null);
    setNotice(null);
    try {
      const r = await api<GenerationResult>('POST', `${path}/certificates`);
      const text = generationSummary(r);
      if (r.notEligible.length && !r.created.length) setError(text);
      else setNotice(text);
      await refresh();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function generateOne(p: ParticipantView) {
    setBusy(`cert-${p.studentId}`);
    setError(null);
    setNotice(null);
    try {
      const c = await api<CertificateView>('POST', `${path}/certificates/${encodeURIComponent(p.studentId)}`);
      setNotice(`${c.title} ${c.certificateId} was created for ${p.fullName}.`);
      await refresh();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(null);
    }
  }

  async function deleteEvent() {
    setBusy('delete');
    setDialogError(null);
    try {
      await api('DELETE', path!);
      setDeleting(false);
      router.replace({ pathname: '/admin/events', params: { deleted: event!.title } });
    } catch (e) {
      fail(e, setDialogError);
    } finally {
      setBusy(null);
    }
  }

  const absentNote = notEligibleNote(event.participants);
  const generateAllButton = (
    <Button
      size="small"
      label="Generate for all attendees"
      onPress={generateAll}
      busy={busy === 'all'}
      disabled={dirty || event.participants.length === 0}
      accessibilityHint={dirty ? 'Save attendance first' : undefined}
      style={phone ? styles.left : undefined}
    />
  );
  // on phones the button goes under the heading (it does not fit beside it at 320 px)
  const certificatesPanel = (full: boolean) => (
    <Panel title="Certificates" action={phone ? undefined : generateAllButton} style={full ? { paddingVertical: s(18) } : undefined}>
      {phone && generateAllButton}
      {dirty && <Txt v="small" color={colors.danger}>Save attendance first. Certificates use the saved attendance.</Txt>}
      {!full && !!absentNote && <Txt v="small">{absentNote}</Txt>}
      {full && (event.participants.length === 0 ? (
        <EmptyState text="No participants yet. Add members in Participants and attendance." />
      ) : (
        <DataTable
          rows={event.participants}
          rowKey={(p) => p.studentId}
          actionsFlex={1.3}
          rowLabel={(p) => `${p.fullName}, ${p.certificateType ?? 'no certificate'}, ${p.certificateId ?? ''}`}
          columns={[
            { key: 'student', label: 'Student', flex: 2.4, title: true, render: (p) => p.fullName },
            { key: 'type', label: 'Type', flex: 1.5, render: (p) => (p.certificateType ? <Pill label={p.certificateType} /> : p.certificateState === 'CAN_GENERATE' ? <Pill label={p.role === 'ORGANIZER' ? 'Appreciation' : 'Participation'} /> : '-') },
            { key: 'id', label: 'Certificate ID', flex: 1.6, render: (p) => p.certificateId ?? '-' },
          ]}
          actions={(p) =>
            p.certificateState === 'ISSUED' && p.certificateId ? (
              <Button size="small" label="View" variant="outline" onPress={() => router.push(certificateHref(p.certificateId!))} />
            ) : p.certificateState === 'CAN_GENERATE' ? (
              <Button size="small" label="Generate" onPress={() => generateOne(p)} busy={busy === `cert-${p.studentId}`} disabled={dirty} />
            ) : (
              <Pill label="Not eligible" tone="bad" />
            )
          }
        />
      ))}
    </Panel>
  );

  return (
    <Screen title={event.title} subtitle={`${event.organizationName} · ${shortDate(event.eventDate)}`}>
      <Pressable accessibilityRole="link" onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/events'))} hitSlop={8} style={styles.back}>
        <LineIcon icon={ChevronLeft} color={colors.primaryDeep} size={s(20)} />
        <Txt v="label" color={colors.primaryDeep}>Events</Txt>
      </Pressable>
      {!!event.description && <Txt v="body" color={colors.muted}>{event.description}</Txt>}
      {!!error && <Banner text={error} onClose={() => setError(null)} />}
      {!!notice && <Banner tone="info" text={notice} onClose={() => setNotice(null)} />}
      <View style={[styles.tabsRow, { gap: s(space.md) }]}>
        <View style={styles.grow}>
          <ChipRow label="Event sections">
            <Chip label="Participants and attendance" selected={tab === 'participants'} onPress={() => setTab('participants')} />
            <Chip label="Certificates" selected={tab === 'certificates'} onPress={() => setTab('certificates')} />
          </ChipRow>
        </View>
        {event.canDelete && (
          <View style={[styles.deleteBox, { gap: s(space.sm) }]}>
            {!phone && <Txt v="small">Can be deleted until {longDate(event.deleteUntil)}</Txt>}
            <IconButton name="delete" label={`Delete ${event.title}. Possible until ${longDate(event.deleteUntil)}`} onPress={() => { setDialogError(null); setDeleting(true); }} />
          </View>
        )}
      </View>

      {tab === 'participants' ? (
        <>
          <Panel style={{ paddingVertical: s(18) }}>
            <AddParticipant event={event} path={path!} onAdded={(d, name) => { setOverride(d); setError(null); setNotice(`${name} was added.`); }} />
            {event.participants.length === 0 ? (
              <EmptyState text="No participants yet. Add members of the organization above." />
            ) : (
              <DataTable
                rows={event.participants}
                rowKey={(p) => p.studentId}
                actionsFlex={0.8}
                rowLabel={(p) => `${p.fullName}, ${EVENT_ROLE[p.role]}, attended ${attendedNow(p) ? 'yes' : 'no'}`}
                corner={(p) =>
                  p.certificateState === 'ISSUED' ? <View accessible={false} style={styles.iconSpace} /> : (
                    <IconButton name="delete" label={`Remove ${p.fullName}`} onPress={() => { setDialogError(null); setRemoving(p); }} />
                  )
                }
                columns={[
                  { key: 'student', label: 'Student', flex: 2.6, title: true, render: (p) => p.fullName },
                  { key: 'role', label: 'Role', flex: 1.5, render: (p) => <Pill label={EVENT_ROLE[p.role]} tone={p.role === 'ORGANIZER' ? 'info' : 'plain'} /> },
                  { key: 'attended', label: 'Attended', flex: 1.5, render: (p) => <AttendedToggle participant={p} value={attendedNow(p)} changed={p.studentId in pending} onToggle={() => toggle(p)} /> },
                ]}
              />
            )}
            {event.participants.length > 0 && (
              <View style={[styles.saveRow, { gap: s(space.md) }]}>
                <Button label="Save attendance" onPress={saveAttendance} busy={busy === 'attendance'} disabled={!dirty} />
                {dirty && (
                  <Txt v="small" color={colors.primaryDeep}>
                    {changes.length} unsaved change{changes.length === 1 ? '' : 's'}
                  </Txt>
                )}
              </View>
            )}
          </Panel>
          {certificatesPanel(false)}
        </>
      ) : (
        certificatesPanel(true)
      )}

      <ConfirmDialog
        visible={!!removing}
        title={removing ? `Remove ${removing.fullName}?` : ''}
        message={`${removing?.fullName ?? 'This student'} is taken off ${event.title}, with their attendance for it. They stay a member of ${event.organizationName}.`}
        confirmLabel="Remove participant"
        busy={busy === 'remove'}
        error={dialogError}
        onCancel={() => setRemoving(null)}
        onConfirm={removeParticipant}
      />
      <ConfirmDialog
        visible={deleting}
        title={`Delete ${event.title}?`}
        message={`The event, its ${event.participants.length} participant${event.participants.length === 1 ? '' : 's'} and their attendance are removed. This cannot be undone.`}
        confirmLabel="Delete event"
        busy={busy === 'delete'}
        error={dialogError}
        onCancel={() => setDeleting(false)}
        onConfirm={deleteEvent}
      />
    </Screen>
  );
}

/** "Member  Role: Attendee  Add" (p35): only members of the organization who are not participants yet. */
function AddParticipant({ event, path, onAdded }: { event: EventDetail; path: string; onAdded: (d: EventDetail, name: string) => void }) {
  const s = useScale();
  const handle = useApiErrorHandler();
  const [member, setMember] = useState<{ studentId: string; fullName: string } | null>(null);
  const [role, setRole] = useState<EventRole>('ATTENDEE');
  const [picking, setPicking] = useState<'member' | 'role' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const available = event.addableMembers;

  async function add() {
    if (!member) {
      setError('Choose a member.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const d = await api<EventDetail>('POST', `${path}/participants`, { studentId: member.studentId, role });
      onAdded(d, member.fullName);
      setMember(null);
      setRole('ATTENDEE');
    } catch (e) {
      if (isOutage(e)) setError(DATA_STORE);
      else if (!handle(e)) setError(e instanceof ApiError ? e.message : DATA_STORE);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: s(6) }}>
      <View style={[styles.addRow, { gap: s(space.sm) }]}>
        <PickPill
          label={member ? member.fullName : 'Member'}
          a11y={member ? `Member: ${member.fullName}. Change` : 'Choose a member'}
          empty={!member}
          invalid={!!error && !member}
          onPress={() => setPicking('member')}
        />
        <PickPill label={`Role: ${EVENT_ROLE[role]}`} a11y={`Role: ${EVENT_ROLE[role]}. Change`} onPress={() => setPicking('role')} />
        <Button size="small" label="Add" variant="outline" onPress={add} busy={busy} />
      </View>
      {!!error && <Txt v="small" role="alert" color={colors.danger}>{error}</Txt>}
      <SelectDialog
        visible={picking === 'member'}
        title="Choose a member"
        searchable
        emptyText={`Every member of ${event.organizationName} is already added, or it has no members yet.`}
        options={available.map((m) => ({ value: m.studentId, label: m.fullName, hint: m.studentId }))}
        value={member?.studentId}
        onSelect={(id) => {
          setMember(available.find((m) => m.studentId === id) ?? null);
          setPicking(null);
          setError(null);
        }}
        onClose={() => setPicking(null)}
      />
      <SelectDialog
        visible={picking === 'role'}
        title="Choose a role"
        options={[
          { value: 'ATTENDEE', label: 'Attendee', hint: 'Certificate of Participation' },
          { value: 'ORGANIZER', label: 'Organizer', hint: 'Certificate of Appreciation' },
        ]}
        value={role}
        onSelect={(v) => {
          setRole(v as EventRole);
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
    </View>
  );
}

function PickPill({ label, a11y, onPress, empty = false, invalid = false }: { label: string; a11y: string; onPress: () => void; empty?: boolean; invalid?: boolean }) {
  const s = useScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      hitSlop={4}
      onPress={onPress}
      style={[styles.pickPill, invalid && styles.pickInvalid, { minHeight: s(40), paddingHorizontal: s(16), borderRadius: s(radius.pill) }]}>
      <Txt v="label" color={empty ? colors.muted : colors.ink} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

/**
 * Yes / No for one participant (a switch). Someone who already has a certificate stays Yes (backend rule),
 * so the control is locked for them.
 */
function AttendedToggle({ participant, value, changed, onToggle }: { participant: ParticipantView; value: boolean; changed: boolean; onToggle: () => void }) {
  const s = useScale();
  const locked = participant.certificateState === 'ISSUED';
  return (
    <Pressable
      role="switch"
      aria-checked={value}
      accessibilityLabel={`${participant.fullName} attended`}
      accessibilityHint={locked ? 'Has a certificate, so attendance stays Yes' : 'Changes attendance. Save attendance to keep it.'}
      aria-disabled={locked}
      disabled={locked}
      hitSlop={8}
      onPress={onToggle}
      style={[
        styles.toggle,
        value ? styles.yes : styles.no,
        changed && styles.changed,
        { minHeight: s(32), minWidth: s(64), paddingHorizontal: s(14), borderRadius: s(radius.pill) },
        locked && styles.locked,
      ]}>
      <Txt v="label" color={value ? pastel.mint.ink : pastel.pink.ink}>
        {value ? 'Yes' : 'No'}
      </Txt>
    </Pressable>
  );
}

const styles = createStyles({
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 32, cursor: 'pointer' },
  tabsRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  grow: { flex: 1, minWidth: 0 },
  deleteBox: { flexDirection: 'row', alignItems: 'center' },
  left: { alignSelf: 'flex-start' },
  iconSpace: { width: 44, height: 44 },
  addRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  saveRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  pickPill: { justifyContent: 'center', backgroundColor: colors.background, borderWidth: 1.5, borderColor: colors.line, cursor: 'pointer', maxWidth: 280 },
  pickInvalid: { borderColor: colors.danger },
  toggle: { alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent', cursor: 'pointer', alignSelf: 'flex-start' },
  yes: { backgroundColor: pastel.mint.bg },
  no: { backgroundColor: pastel.pink.bg },
  changed: { borderColor: colors.primary, borderStyle: 'dashed' },
  locked: { cursor: 'auto', opacity: 0.85 } as object,
});
