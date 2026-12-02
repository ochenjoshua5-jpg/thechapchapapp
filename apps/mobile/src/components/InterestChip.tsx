import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type InterestChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  accessibilityHint?: string;
};

export function InterestChip({
  label,
  selected,
  onPress,
  disabled = false,
  accessibilityHint,
}: InterestChipProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityHint={accessibilityHint}
      accessibilityLabel={label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected, disabled }}
      disabled={disabled}
      focusable={!disabled}
      onBlur={() => setFocused(false)}
      onFocus={() => setFocused(true)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        disabled && styles.disabled,
        focused && !disabled && styles.focused,
        pressed && !disabled && styles.pressed,
      ]}
    >
      <Text
        allowFontScaling
        style={[
          styles.label,
          selected && styles.selectedLabel,
          disabled && styles.disabledLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.border,
    borderRadius: designTokens.radii.pill,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  selected: {
    backgroundColor: designTokens.colors.primary,
    borderColor: designTokens.colors.primary,
  },
  disabled: {
    backgroundColor: designTokens.colors.disabledSurface,
    borderColor: designTokens.colors.border,
  },
  focused: {
    borderColor: designTokens.colors.focus,
    borderWidth: designTokens.state.focusRingWidth,
  },
  pressed: {
    opacity: designTokens.state.pressedOpacity,
  },
  label: {
    color: designTokens.colors.foreground,
    fontSize: designTokens.typography.pill,
  },
  selectedLabel: {
    color: designTokens.colors.onPrimary,
    fontWeight: '600',
  },
  disabledLabel: {
    color: designTokens.colors.disabledForeground,
  },
});
