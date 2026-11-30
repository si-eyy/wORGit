import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { StaffOrgRow } from '@/api/types';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { SelectDialog } from '@/components/select-dialog';
import { TextField } from '@/components/text-field';
import { Banner, Panel, Skeleton, Txt } from '@/components/ui';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { isOutage, useLoad } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { validateEvent, type EventErrors } from '@/lib/events';
import { eventHref } from '@/nav/routes';
import { colors, createStyles, layout, radius, space } from '@/theme/tokens';

const DATA_STORE = 'We could not reach the database. Try again.';
const chars = (t: string) => [...t].length;

/**
 * AD-10 Create event (p34): Title, Organization, Date, Description; Save event / Cancel. No edit mode and no
 * end time, venue or capacity (spec section 4). Past dates are allowed (recording an event afterwards).
 */
export default function NewEventScreen() {
  const params = useLocalSearchParams<{ org?: string }>();
  const orgs = useLoad<StaffOrgRow[]>('/api/admin/organizations');
  return (
    <Screen title="Create event">
      {orgs.loading && !orgs.data ? <Skeleton height={420} /> : <EventForm organizations={orgs.data ?? []} initialOrg={params.org} />}
    </Screen>
  );
}

function EventForm({ organizations, initialOrg }: { organizations: StaffOrgRow[]; initialOrg?: string }) {
  const s = useScale();
  const handle = useApiErrorHandler();
  const only = organizations.length === 1 ? organizations[0].orgId : '';
  const [orgId, setOrgId] = useState(organizations.some((o) => o.orgId === initialOrg) ? initialOrg! : only);
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<EventErrors & { form?: string }>({});
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const org = organizations.find((o) => o.orgId === orgId);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/admin/events'));

  async function save() {
    const e = validateEvent({ orgId, title, eventDate, description });
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const created = await api<{ eventId: string }>('POST', '/api/admin/events', {
        orgId,
        title: title.trim(),
        eventDate: eventDate.trim(),
        description: description.trim(),
      });
      router.replace(eventHref(created.eventId, { created: true }));
    } catch (err) {
      if (isOutage(err)) setErrors({ form: DATA_STORE });
      else if (!handle(err)) {
        const f = err instanceof ApiError ? err.field : undefined;
        const m = err instanceof ApiError ? err.message : DATA_STORE;
        setErrors(f === 'title' || f === 'eventDate' || f === 'description' || f === 'orgId' ? { [f]: m } : { form: m });
      }
    } finally {
      setBusy(false);
    }
  }

  if (organizations.length === 0) {
    return (
      <Panel>
        <Txt v="body">You have no organization to create an event for.</Txt>
        <Button label="Back to Events" variant="outline" onPress={back} style={styles.left} />
      </Panel>
    );
  }

  return (
    <Panel style={[styles.form, { maxWidth: s(620) }]}>
      <TextField
        label="Title"
        value={title}
        onChangeText={(t) => {
          setTitle(t);
          setErrors((e) => ({ ...e, title: undefined }));
        }}
        error={errors.title}
        placeholder="Hackathon 2026"
        counter={{ count: chars(title.trim()), max: 250 }}
      />
      <View style={{ gap: 6 }}>
        <Txt v="label">Organization</Txt>
        {organizations.length === 1 ? (
          <View style={[styles.pick, styles.fixed, { minHeight: s(48), paddingHorizontal: s(14), borderRadius: s(radius.item) }]}>
            <Txt v="body">{org?.name}</Txt>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={org ? `Organization: ${org.name}. Change` : 'Choose an organization'}
            onPress={() => setPicking(true)}
            style={[styles.pick, !!errors.orgId && styles.pickError, { minHeight: s(48), paddingHorizontal: s(14), borderRadius: s(radius.item) }]}>
            <Txt v="body" color={org ? colors.ink : colors.faint} numberOfLines={1}>
              {org ? org.name : 'Choose an organization'}
            </Txt>
          </Pressable>
        )}
        {!!errors.orgId && <Txt v="small" role="alert" color={colors.danger}>{errors.orgId}</Txt>}
      </View>
      <TextField
        label="Date"
        value={eventDate}
        onChangeText={(t) => {
          setEventDate(t);
          setErrors((e) => ({ ...e, eventDate: undefined }));
        }}
        error={errors.eventDate}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
      <TextField
        label="Description"
        value={description}
        onChangeText={(t) => {
          setDescription(t);
          setErrors((e) => ({ ...e, description: undefined }));
        }}
        error={errors.description}
        placeholder="Short description..."
        counter={{ count: chars(description.trim()), max: 250 }}
        multiline
      />
      {!!errors.form && <Banner text={errors.form} />}
      <View style={[styles.buttons, { gap: s(space.md) }]}>
        <Button label="Save event" onPress={save} busy={busy} />
        <Button label="Cancel" variant="outline" onPress={back} disabled={busy} />
      </View>
      <SelectDialog
        visible={picking}
        title="Choose an organization"
        options={organizations.map((o) => ({ value: o.orgId, label: o.name }))}
        value={orgId}
        searchable={organizations.length > 8}
        onSelect={(v) => {
          setOrgId(v);
          setPicking(false);
          setErrors((e) => ({ ...e, orgId: undefined }));
        }}
        onClose={() => setPicking(false)}
      />
    </Panel>
  );
}

const styles = createStyles({
  form: { width: '100%' },
  left: { alignSelf: 'flex-start' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap' },
  pick: { justifyContent: 'center', backgroundColor: colors.background, borderWidth: 1.5, borderColor: colors.line, minHeight: layout.touchTarget, cursor: 'pointer' },
  fixed: { cursor: 'auto' } as object,
  pickError: { borderColor: colors.danger },
});
