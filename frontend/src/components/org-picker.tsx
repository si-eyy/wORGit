import { useState } from 'react';
import { View } from 'react-native';

import type { OrgRef } from '@/api/types';
import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, radius, shadow, space } from '@/theme/tokens';

import { SelectDialog } from './select-dialog';
import { TextLink, Txt } from './ui';

export const ALL_ORGS = '';

/**
 * "Organization: Developers Guild  Change" (p38, p42-43). value '' = every organization this person may see,
 * offered only when allowAll is set.
 */
export function OrgPicker({
  organizations, value, onChange, allowAll = false,
}: {
  organizations: OrgRef[];
  value: string;
  onChange: (orgId: string) => void;
  allowAll?: boolean;
}) {
  const s = useScale();
  const [open, setOpen] = useState(false);
  const current = organizations.find((o) => o.orgId === value);
  const label = current ? current.name : allowAll ? 'All organizations' : 'None';
  const options = [
    ...(allowAll ? [{ value: ALL_ORGS, label: 'All organizations' }] : []),
    ...organizations.map((o) => ({ value: o.orgId, label: o.name })),
  ];
  return (
    <View style={[styles.bar, { paddingVertical: s(12), paddingHorizontal: s(20), borderRadius: s(radius.item), gap: s(space.md) }]}>
      <Txt v="body" style={{ flex: 1, minWidth: 0 }} numberOfLines={1}>
        Organization: <Txt v="label">{label}</Txt>
      </Txt>
      {options.length > 1 && <TextLink label="Change" onPress={() => setOpen(true)} />}
      <SelectDialog
        visible={open}
        title="Choose an organization"
        options={options}
        value={value}
        searchable={options.length > 8}
        onSelect={(v) => {
          onChange(v);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}

const styles = createStyles({
  bar: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, boxShadow: shadow.sm },
});
