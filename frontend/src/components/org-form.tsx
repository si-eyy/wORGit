import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Switch, View } from 'react-native';

import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import { CATEGORIES, type OrgInput, type Organization, type SocialLink } from '@/api/types';
import { useApiErrorHandler } from '@/hooks/use-api-error';
import { useBreakpoint } from '@/hooks/use-breakpoint';
import { isOutage } from '@/hooks/use-load';
import { useScale } from '@/hooks/use-scale';
import { parseAmount, peso } from '@/lib/staff';
import { colors, createStyles, radius, space } from '@/theme/tokens';

import { Button } from './button';
import { ImageUpload } from './image-upload';
import { OrgArt, OrgLogo } from './org-card';
import { TextField } from './text-field';
import { Banner, Chip, ChipRow, Panel, TextLink, Txt } from './ui';

const DATA_STORE = 'We could not reach the database. Try again.';
const MAX_TEXT = 250;
const chars = (t: string) => [...t].length;

type Errors = Partial<Record<'name' | 'category' | 'description' | 'contactEmail' | 'contactPhone' | 'membershipFee' | 'interests' | 'socialLinks' | 'form', string>>;

/**
 * AD-03 Organization form. allFields (System Administrator): every field. Otherwise (Facilitator, own
 * organizations): profile content only; name, category, approval and fee are shown but locked (ASSUMED in the
 * spec) and sent back unchanged, so the backend's "no restricted change" rule holds.
 */
export function OrgForm({ org, allFields }: { org?: Organization; allFields: boolean }) {
  const s = useScale();
  const wide = useBreakpoint() === 'desktop';
  const handle = useApiErrorHandler();
  const [name, setName] = useState(org?.name ?? '');
  const [category, setCategory] = useState(org?.category ?? '');
  const [description, setDescription] = useState(org?.description ?? '');
  const [interests, setInterests] = useState<string[]>(org?.interests ?? []);
  const [email, setEmail] = useState(org?.contactEmail ?? '');
  const [phone, setPhone] = useState(org?.contactPhone ?? '');
  const [links, setLinks] = useState<SocialLink[]>(org?.socialLinks ?? []);
  const [approval, setApproval] = useState(org?.requiresApproval ?? false);
  const [fee, setFee] = useState(org ? peso(org.membershipFee).replace(/,/g, '') : '0.00');
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [logoUrl, setLogoUrl] = useState(org?.logoUrl);
  const [coverUrl, setCoverUrl] = useState(org?.coverPhotoUrl);
  const locked = !allFields;

  function check(): Errors {
    const e: Errors = {};
    if (!name.trim()) e.name = 'Name is required.';
    else if (chars(name.trim()) > MAX_TEXT) e.name = `Name must be ${MAX_TEXT} characters or fewer`;
    if (!category) e.category = 'Choose a category from the list.';
    if (chars(description) > MAX_TEXT) e.description = `Description must be ${MAX_TEXT} characters or fewer`;
    if (parseAmount(fee) === null) e.membershipFee = 'Enter the fee as a number, for example 100.00.';
    if (links.some((l) => !l.platform.trim() || !/^https?:\/\//i.test(l.url.trim()))) {
      e.socialLinks = 'Each social link needs a platform and a link starting with http:// or https://';
    }
    return e;
  }

  async function save() {
    const e = check();
    setErrors(e);
    if (Object.keys(e).length) return;
    const body: OrgInput = {
      name: locked && org ? org.name : name.trim(),
      category: locked && org ? org.category : category,
      description,
      requiresApproval: locked && org ? org.requiresApproval : approval,
      membershipFee: locked && org ? org.membershipFee : (parseAmount(fee) ?? 0),
      contactEmail: email.trim(),
      contactPhone: phone.trim(),
      interests,
      socialLinks: links.map((l) => ({ platform: l.platform.trim(), url: l.url.trim() })),
    };
    setBusy(true);
    try {
      if (org) await api('PUT', `/api/admin/organizations/${org.orgId}`, body);
      else await api('POST', '/api/admin/organizations', body);
      router.replace({ pathname: '/admin/organizations', params: { saved: body.name } });
    } catch (err) {
      if (isOutage(err)) setErrors({ form: DATA_STORE });
      else if (!handle(err)) {
        const field = err instanceof ApiError ? err.field : undefined;
        const message = err instanceof ApiError ? err.message : DATA_STORE;
        setErrors(field && field in fieldLabels ? { [field]: message } : { form: message });
      }
    } finally {
      setBusy(false);
    }
  }

  const toggleInterest = (i: string) => setInterests((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  const setLink = (index: number, patch: Partial<SocialLink>) =>
    setLinks((p) => p.map((l, i) => (i === index ? { ...l, ...patch } : l)));

  return (
    <View style={[wide && styles.columns, { gap: s(space.lg) }]}>
      <View style={[styles.col, { gap: s(space.lg) }]}>
        <Panel title="Listing">
          {locked ? (
            <View style={{ gap: s(6) }}>
              <Txt v="small">Name, category, approval and fee are set by the System Administrator.</Txt>
              <ReadOnly label="Name" value={name} />
              <ReadOnly label="Category" value={category} />
              <ReadOnly label="Requires approval" value={approval ? 'Yes' : 'No'} />
              <ReadOnly label="Membership fee" value={org && org.membershipFee > 0 ? `PHP ${peso(org.membershipFee)}` : 'No fee'} />
            </View>
          ) : (
            <>
              <TextField label="Name" value={name} onChangeText={setName} error={errors.name} counter={{ count: chars(name.trim()), max: MAX_TEXT }} />
              <View style={{ gap: s(6) }}>
                <Txt v="label">Category</Txt>
                <ChipRow label="Category">
                  {CATEGORIES.map((c) => (
                    <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
                  ))}
                </ChipRow>
                {!!errors.category && <Txt v="label" role="alert" color={colors.danger}>{errors.category}</Txt>}
              </View>
            </>
          )}
          <TextField
            label="Description"
            value={description}
            onChangeText={setDescription}
            error={errors.description}
            multiline
            placeholder="Short description..."
            counter={{ count: chars(description), max: MAX_TEXT }}
          />
          {!locked && (
            <>
              <View style={[styles.switchRow, { gap: s(12) }]}>
                <Switch
                  value={approval}
                  onValueChange={setApproval}
                  accessibilityLabel="Requires approval to join"
                  trackColor={{ false: '#CFC6E3', true: colors.primary }}
                  thumbColor={colors.white}
                  {...({ activeThumbColor: colors.white } as object)}
                />
                <Txt v="label">Requires approval to join</Txt>
              </View>
              <TextField
                label="Membership fee (PHP)"
                value={fee}
                onChangeText={setFee}
                error={errors.membershipFee}
                keyboardType="decimal-pad"
                inputMode="decimal"
              />
            </>
          )}
        </Panel>

        <Panel title="Logo and cover photo">
          <View style={[styles.media, { gap: s(space.lg) }]}>
            <View style={{ gap: s(space.sm) }}>
              <OrgLogo orgId={org?.orgId ?? 'new'} name={name || 'New'} logoUrl={logoUrl} size={s(72)} />
              {org && <ImageUpload orgId={org.orgId} slot="logo" hasImage={!!logoUrl} onUploaded={setLogoUrl} />}
            </View>
            <View style={{ flex: 1, minWidth: s(160), gap: s(space.sm) }}>
              {coverUrl ? (
                <Image source={{ uri: coverUrl }} style={{ height: s(72), borderRadius: s(radius.item) }} resizeMode="cover" accessibilityLabel={`Cover photo of ${name}`} accessibilityIgnoresInvertColors />
              ) : (
                <OrgArt orgId={org?.orgId ?? 'new'} name={name || 'New'} height={s(72)} rounded={s(radius.item)} showInitials={false} />
              )}
              {org && <ImageUpload orgId={org.orgId} slot="cover" hasImage={!!coverUrl} onUploaded={setCoverUrl} />}
            </View>
          </View>
          <Txt v="small">
            {org
              ? 'JPEG, PNG or WebP, up to 2 MB. A new picture is saved at once and replaces the old one.'
              : 'Save the organization first, then add its logo and cover photo.'}
          </Txt>
        </Panel>
      </View>

      <View style={[styles.col, { gap: s(space.lg) }]}>
        <Panel title="Interests">
          <ChipRow label="Interests">
            {CATEGORIES.map((i) => (
              <Chip key={i} label={i} multi selected={interests.includes(i)} onPress={() => toggleInterest(i)} />
            ))}
          </ChipRow>
          {!!errors.interests && <Txt v="label" role="alert" color={colors.danger}>{errors.interests}</Txt>}
        </Panel>

        <Panel title="Contact and links">
          <TextField label="Contact email" value={email} onChangeText={setEmail} error={errors.contactEmail} keyboardType="email-address" autoCapitalize="none" />
          <TextField label="Contact phone" value={phone} onChangeText={setPhone} error={errors.contactPhone} keyboardType="phone-pad" />
          <View style={{ gap: s(space.md) }}>
            <Txt v="label">Social links</Txt>
            {links.length === 0 && <Txt v="small">No social links yet.</Txt>}
            {links.map((l, i) => (
              <View key={i} style={[styles.linkRow, { gap: s(space.sm), padding: s(12), borderRadius: s(radius.item) }]}>
                <View style={{ flex: 1, minWidth: s(120) }}>
                  <TextField label={`Platform ${i + 1}`} value={l.platform} onChangeText={(t) => setLink(i, { platform: t })} placeholder="Facebook" />
                </View>
                <View style={{ flex: 2, minWidth: s(180) }}>
                  <TextField label={`Link ${i + 1}`} value={l.url} onChangeText={(t) => setLink(i, { url: t })} placeholder="https://" autoCapitalize="none" keyboardType="url" />
                </View>
                <TextLink label="Remove" onPress={() => setLinks((p) => p.filter((_, x) => x !== i))} />
              </View>
            ))}
            {!!errors.socialLinks && <Txt v="label" role="alert" color={colors.danger}>{errors.socialLinks}</Txt>}
            <Button label="Add link" variant="outline" onPress={() => setLinks((p) => [...p, { platform: '', url: '' }])} style={styles.left} />
          </View>
        </Panel>

        {!!errors.form && <Banner text={errors.form} />}
        {Object.keys(errors).length > 0 && !errors.form && <Banner text="Check the fields marked in red." />}
        <View style={[styles.buttons, { gap: s(space.md) }]}>
          <Button label="Save" onPress={save} busy={busy} />
          <Button label="Cancel" variant="outline" onPress={() => (router.canGoBack() ? router.back() : router.replace('/admin/organizations'))} />
        </View>
      </View>
    </View>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.readOnly}>
      <Txt v="small" style={{ width: 140 }}>{label}</Txt>
      <Txt v="label" style={{ flex: 1 }}>{value}</Txt>
    </View>
  );
}

const fieldLabels = {
  name: 1, category: 1, description: 1, contactEmail: 1, contactPhone: 1, membershipFee: 1, interests: 1, socialLinks: 1,
};

const styles = createStyles({
  columns: { flexDirection: 'row', alignItems: 'flex-start' },
  col: { flex: 1, minWidth: 0 },
  switchRow: { flexDirection: 'row', alignItems: 'center' },
  readOnly: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm, minHeight: 28 },
  media: { flexDirection: 'row', alignItems: 'flex-start', flexWrap: 'wrap' },
  linkRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', backgroundColor: colors.background },
  buttons: { flexDirection: 'row', flexWrap: 'wrap' },
  left: { alignSelf: 'flex-start' },
});
