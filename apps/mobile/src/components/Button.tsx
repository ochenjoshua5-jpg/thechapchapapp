import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  children,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
  accessibilityState,
  onFocus,
  onBlur,
  onPress,
  ...pressableProps
}: ButtonProps) {
  const [focused, setFocused] = useState(false);
  const isDisabled = disabled || loading;
  const textColor = isDisabled
    ? designTokens.provisional.colors.mutedForeground
    : buttonTextColors[variant];
  const spinnerColor = variant === 'primary' || variant === 'danger'
    ? designTokens.verified.colors.white
    : designTokens.verified.colors.primary;

  return (
    <Pressable
      {...pressableProps}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      focusable={!isDisabled}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        isDisabled && styles.disabled,
        focused && styles.focused,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? <ActivityIndicator accessibilityLabel="Loading" color={spinnerColor} size="small" /> : null}
      <Text allowFontScaling style={[styles.label, { color: textColor }]}>
        {children}
      </Text>
    </Pressable>
  );
}

const buttonTextColors: Record<ButtonVariant, string> = {
  primary: designTokens.verified.colors.white,
  secondary: designTokens.verified.colors.primary,
  ghost: designTokens.verified.colors.primary,
  // Dark text preserves contrast on the reference coral error surface.
  danger: designTokens.provisional.colors.foreground,
  dark: designTokens.provisional.colors.authForeground,
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderRadius: designTokens.provisional.dimensions.controlRadius,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: designTokens.verified.dimensions.controlHeight,
    paddingHorizontal: 16,
    width: '100%',
  },
  primary: {
    backgroundColor: designTokens.verified.colors.primary,
    borderColor: designTokens.verified.colors.primary,
    minHeight: designTokens.verified.dimensions.primaryButtonHeight,
  },
  secondary: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.verified.colors.primary,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  danger: {
    backgroundColor: designTokens.verified.colors.error,
    borderColor: designTokens.verified.colors.error,
  },
  dark: {
    backgroundColor: designTokens.provisional.colors.authSurfaceRaised,
    borderColor: designTokens.provisional.colors.authSurfaceRaised,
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
    fontWeight: '600',
    textAlign: 'center',
  },
});
