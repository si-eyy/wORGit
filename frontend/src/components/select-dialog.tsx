import { Check, Search } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';

import { useScale } from '@/hooks/use-scale';
import { colors, createStyles, layout, radius, shadow, space } from '@/theme/tokens';

import { Button } from './button';
import { transition, useHover } from './hover';
import { FadeIn, useReducedMotion } from './motion';
import { EmptyState, Txt } from './ui';

export interface Option {
  value: string;
  label: string;
  hint?: string;
}

/** A list to choose one item from (organization "Change", the record form's member), with search for long lists. */
export function SelectDialog({
  visible, title, options, value, onSelect, onClose, searchable = false, emptyText = 'Nothing to choose from.',
}: {
  visible: boolean;
  title: string;
  options: Option[];
  value?: string | null;
  onSelect: (value: string) => void;
  onClose: () => void;
  searchable?: boolean;
  emptyText?: string;
}) {
  const s = useScale();
  const [query, setQuery] = useState('');
  if (!visible) return null;
  const q = query.trim().toLowerCase();
  const shown = q ? options.filter((o) => o.label.toLowerCase().includes(q) || (o.hint ?? '').toLowerCase().includes(q)) : options;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.dim}>
        <Pressable accessible={false} onPress={() => {}} style={[styles.wrap, { maxWidth: s(460) }]}>
          <FadeIn distance={10}>
            <View role="dialog" aria-modal accessibilityLabel={title} style={[styles.dialog, { padding: s(22), gap: s(space.md) }]}>
              <Txt v="h2" accessibilityRole="header">{title}</Txt>
              {searchable && (
                <View style={[styles.search, { minHeight: s(46), paddingHorizontal: s(14), gap: s(8) }]}>
                  <Search color={colors.muted} size={s(18)} strokeWidth={layout.iconStroke} />
                  <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search"
                    placeholderTextColor={colors.faint}
                    accessibilityLabel={`Search ${title.toLowerCase()}`}
                    style={[styles.input, { fontSize: layout.inputFontSize }]}
                  />
                </View>
              )}
              <ScrollView style={{ maxHeight: s(360) }} contentContainerStyle={{ gap: s(4) }}>
                {shown.length === 0 ? (
                  <EmptyState text={q ? 'No match.' : emptyText} />
                ) : (
                  shown.map((o) => (
                    <OptionRow
                      key={o.value}
                      option={o}
                      selected={o.value === value}
                      onPress={() => {
                        onSelect(o.value);
                        setQuery('');
                      }}
                    />
                  ))
                )}
              </ScrollView>
              <Button label="Cancel" variant="outline" onPress={onClose} style={{ alignSelf: 'flex-end' }} />
            </View>
          </FadeIn>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function OptionRow({ option, selected, onPress }: { option: Option; selected: boolean; onPress: () => void }) {
  const s = useScale();
  const reduced = useReducedMotion();
  const { hovered, hoverProps } = useHover();
  return (
    <Pressable
      accessibilityRole="radio"
      aria-checked={selected}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={option.hint ? `${option.label}, ${option.hint}` : option.label}
      onPress={onPress}
      {...hoverProps}
      style={[styles.option, { padding: s(12), borderRadius: s(radius.item), gap: s(10) }, transition(reduced), selected ? styles.on : hovered && styles.hover]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt v="label">{option.label}</Txt>
        {!!option.hint && <Txt v="small" style={{ fontSize: s(13) }}>{option.hint}</Txt>}
      </View>
      {selected && <Check color={colors.primaryDeep} size={s(18)} strokeWidth={2.2} />}
    </Pressable>
  );
}

const styles = createStyles({
  dim: { flex: 1, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center', padding: space.lg },
  wrap: { width: '100%', cursor: 'auto' },
  dialog: { backgroundColor: colors.surface, borderRadius: radius.panel, boxShadow: shadow.lg },
  search: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.background, borderRadius: radius.pill },
  input: { flex: 1, minWidth: 0, color: colors.ink, paddingVertical: 8, outlineStyle: 'none' } as object,
  option: { flexDirection: 'row', alignItems: 'center', minHeight: layout.touchTarget, cursor: 'pointer' },
  on: { backgroundColor: colors.primaryPill },
  hover: { backgroundColor: colors.primarySoft },
});
