import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type InterestChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
};

export function InterestChip({ label, selected, onPress, disabled = false }: InterestChipProps) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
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
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.provisional.colors.border,
    borderRadius: designTokens.verified.dimensions.pillRadius,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: designTokens.verified.dimensions.minimumTouchTarget,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  selected: {
    backgroundColor: designTokens.verified.colors.primary,
    borderColor: designTokens.verified.colors.primary,
  },
  disabled: {
    backgroundColor: designTokens.verified.colors.disabled,
    borderColor: designTokens.provisional.colors.border,
  },
  focused: {
    borderColor: designTokens.provisional.colors.focusOutline,
    borderWidth: 2.5,
  },
  pressed: {
    opacity: 0.82,
  },
  label: {
    color: designTokens.provisional.colors.foreground,
  },
  selectedLabel: {
    color: designTokens.verified.colors.white,
    fontWeight: '600',
  },
  disabledLabel: {
    color: designTokens.provisional.colors.mutedForeground,
  },
});
