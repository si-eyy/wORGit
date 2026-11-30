import { forwardRef, useState, type ComponentRef } from 'react';
import { Pressable, Text, TextInput, View, type TextInputProps } from 'react-native';

import { colors, createStyles, layout, radius } from '@/theme/tokens';

interface Props extends Omit<TextInputProps, 'style'> {
  label: string;
  error?: string | null;
  /** Adds the Show / Hide toggle of the password field. */
  password?: boolean;
}

/** Labeled input, 16 px text (no zoom on iOS), 44 px tall, error text under it. */
/** What a ref to the field points at (React Native 0.88 instance type). */
export type TextFieldHandle = ComponentRef<typeof TextInput>;

export const TextField = forwardRef<TextFieldHandle, Props>(function TextField({ label, error, password, ...input }, ref) {
  const [hidden, setHidden] = useState(true);
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label} nativeID={`${label}-label`}>{label}</Text>
      <View style={[styles.box, focused && styles.boxFocus, !!error && styles.boxError]}>
        <TextInput
          ref={ref}
          accessibilityLabel={label}
          aria-labelledby={`${label}-label`}
          placeholderTextColor={colors.faint}
          secureTextEntry={password ? hidden : false}
          style={styles.input}
          {...input}
          onFocus={(e) => {
            setFocused(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            input.onBlur?.(e);
          }}
        />
        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            onPress={() => setHidden((h) => !h)}
            hitSlop={8}
            style={styles.toggle}>
            <Text style={styles.toggleText}>{hidden ? 'Show' : 'Hide'}</Text>
          </Pressable>
        )}
      </View>
      {!!error && (
        <Text accessibilityLiveRegion="polite" role="alert" style={styles.error}>
          {error}
        </Text>
      )}
    </View>
  );
});

const styles = createStyles({
  wrap: { gap: 6 },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  box: {
    minHeight: layout.touchTarget + 4,
    borderRadius: radius.item,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: colors.line,
  },
  boxFocus: { borderColor: colors.primary, backgroundColor: colors.surface, boxShadow: '0px 0px 0px 4px rgba(115, 87, 201, 0.14)' },
  boxError: { borderColor: colors.danger },
  // minWidth 0 lets the web input shrink so the Show / Hide button stays inside the box on narrow screens
  input: { flex: 1, minWidth: 0, width: '100%', fontSize: layout.inputFontSize, color: colors.ink, paddingVertical: 10, outlineStyle: 'none' } as object,
  toggle: { minHeight: layout.touchTarget, justifyContent: 'center', paddingLeft: 12 },
  toggleText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  error: { fontSize: 14, color: colors.danger },
});
