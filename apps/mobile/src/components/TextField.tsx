import { useState } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type TextFieldProps = Omit<TextInputProps, 'accessibilityLabel'> & {
  label: string;
  accessibilityLabel?: string;
  error?: string;
  disabled?: boolean;
};

export function TextField({
  label,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  disabled = false,
  editable = true,
  error,
  onFocus,
  onBlur,
  style,
  ...textInputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const isDisabled = disabled || !editable;
  const hint = [accessibilityHint, error].filter(Boolean).join('. ') || undefined;

  const handleFocus: NonNullable<TextInputProps['onFocus']> = (event) => {
    setFocused(true);
    onFocus?.(event);
  };
  const handleBlur: NonNullable<TextInputProps['onBlur']> = (event) => {
    setFocused(false);
    onBlur?.(event);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...textInputProps}
        accessibilityHint={hint}
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ ...accessibilityState, disabled: isDisabled }}
        editable={!isDisabled}
        onBlur={handleBlur}
        onFocus={handleFocus}
        placeholderTextColor={designTokens.provisional.colors.mutedForeground}
        style={[
          styles.input,
          isDisabled && styles.disabled,
          focused && !isDisabled && !error && styles.focused,
          error && styles.error,
          style,
        ]}
      />
      {error ? (
        <Text accessibilityRole="alert" style={styles.errorText}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: designTokens.spacing.xs,
    width: '100%',
  },
  label: {
    color: designTokens.provisional.colors.foreground,
    fontSize: designTokens.typography.size.secondary,
    fontWeight: designTokens.typography.weights.semibold,
  },
  input: {
    backgroundColor: designTokens.verified.colors.inputDefault,
    borderColor: 'transparent',
    borderRadius: designTokens.provisional.dimensions.controlRadius,
    borderWidth: 1.5,
    color: designTokens.provisional.colors.foreground,
    minHeight: designTokens.verified.dimensions.textFieldHeight,
    fontSize: designTokens.typography.size.body,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  focused: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.verified.colors.primary,
  },
  error: {
    borderColor: designTokens.verified.colors.error,
  },
  disabled: {
    backgroundColor: designTokens.verified.colors.disabled,
    color: designTokens.provisional.colors.mutedForeground,
  },
  errorText: {
    color: designTokens.provisional.colors.foreground,
  },
});
