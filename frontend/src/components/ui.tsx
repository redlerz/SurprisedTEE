import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { colors, fonts, hardShadow, palette, radii, sticker } from '../theme';
import { t } from '../i18n';

export function Title({ children }: { children: string }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Subtitle({ children }: { children: string }) {
  return <Text style={styles.subtitle}>{children}</Text>;
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
  secondary,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        (disabled || loading) && styles.buttonDisabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? colors.text : '#fff'} />
      ) : (
        <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  swatch,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  /** Optional colour dot shown before the label. */
  swatch?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch }]} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  required,
  error,
  ...props
}: { label: string; required?: boolean; error?: string | null } & TextInputProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? <Text style={styles.required}> *</Text> : null}
      </Text>
      <TextInput
        placeholderTextColor="#8A8475"
        accessibilityLabel={required ? t('common.requiredA11y', { label }) : label}
        {...props}
        style={[styles.input, props.multiline && styles.inputMulti, error ? styles.inputError : null, props.style]}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

export function FieldError({ children }: { children: string | null | undefined }) {
  if (!children) return null;
  return <Text style={styles.fieldError}>{children}</Text>;
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ErrorText({ children }: { children: string | null }) {
  if (!children) return null;
  return <Text style={styles.error}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 38, lineHeight: 40, fontFamily: fonts.display },
  subtitle: { color: colors.muted, fontSize: 16, lineHeight: 22, marginTop: 6, fontFamily: fonts.body },
  button: {
    backgroundColor: palette.cobalt,
    borderRadius: radii.pill,
    borderWidth: 4,
    borderColor: palette.ink,
    minHeight: 58,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginRight: 5,
    ...hardShadow(5),
  },
  buttonSecondary: { backgroundColor: palette.white, borderWidth: 3, ...hardShadow(4) },
  buttonDisabled: { backgroundColor: '#B9BDF5', boxShadow: `3px 3px 0px ${palette.ink}` },
  pressed: { transform: [{ translateX: 3 }, { translateY: 3 }], boxShadow: `2px 2px 0px ${palette.ink}` },
  buttonText: { color: '#fff', fontSize: 21, fontFamily: fonts.display, letterSpacing: 0.4 },
  buttonTextSecondary: { color: colors.text, fontSize: 16, fontFamily: fonts.bodyBold, letterSpacing: 0 },
  chip: {
    borderRadius: radii.pill,
    borderWidth: 3,
    borderColor: palette.ink,
    paddingHorizontal: 17,
    paddingVertical: 9,
    backgroundColor: palette.white,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    ...hardShadow(4),
  },
  swatch: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: palette.ink },
  chipSelected: { backgroundColor: palette.pink, transform: [{ rotate: '-2deg' }] },
  chipText: { color: colors.text, fontFamily: fonts.bodyBold, fontSize: 15 },
  chipTextSelected: { color: colors.text },
  field: { gap: 6 },
  fieldLabel: { color: colors.text, fontSize: 13, fontFamily: fonts.bodyBold },
  input: {
    backgroundColor: palette.white,
    borderRadius: radii.md,
    borderWidth: 3,
    borderColor: palette.ink,
    color: colors.text,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: fonts.body,
    ...hardShadow(3),
  },
  inputMulti: { minHeight: 90, textAlignVertical: 'top' },
  inputError: { borderColor: colors.danger, backgroundColor: '#FFF1EE' },
  required: { color: colors.danger, fontFamily: fonts.bodyBold },
  fieldError: { color: colors.danger, fontSize: 13, lineHeight: 18, fontFamily: fonts.bodyBold },
  card: {
    ...sticker(palette.white, 5, 3),
    padding: 16,
    gap: 8,
  },
  error: {
    color: palette.white,
    backgroundColor: colors.danger,
    borderWidth: 3,
    borderColor: palette.ink,
    borderRadius: radii.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    overflow: 'hidden',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: fonts.bodyBold,
  },
});
