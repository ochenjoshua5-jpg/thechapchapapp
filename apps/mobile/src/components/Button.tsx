import { isValidElement, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark';

export type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  children: ReactNode;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

function textLabelFromChildren(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children).trim();
  }
  if (Array.isArray(children)) {
    return children.map(textLabelFromChildren).filter(Boolean).join(' ').trim();
  }
  if (isValidElement<{ children?: ReactNode }>(children)) {
    return textLabelFromChildren(children.props.children);
  }
  return '';
}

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
  const resolvedAccessibilityLabel = accessibilityLabel?.trim() || textLabelFromChildren(children);
  const textColor = isDisabled
    ? designTokens.colors.disabledForeground
    : buttonTextColors[variant];
  const spinnerColor = isDisabled
    ? designTokens.colors.primary
    : buttonTextColors[variant];

  return (
    <Pressable
      {...pressableProps}
      accessibilityLabel={resolvedAccessibilityLabel || undefined}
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
        focused && !isDisabled && styles.focused,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? <LoadingIndicator accessibilityLabel="Loading" color={spinnerColor} size="small" /> : null}
      <Text allowFontScaling style={[styles.label, { color: textColor }]}>
        {children}
      </Text>
    </Pressable>
  );
}

const buttonTextColors: Record<ButtonVariant, string> = {
  primary: designTokens.colors.onPrimary,
  secondary: designTokens.colors.primary,
  ghost: designTokens.colors.primary,
  danger: designTokens.colors.onDanger,
  dark: designTokens.colors.authForeground,
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    justifyContent: 'center',
    minHeight: designTokens.verified.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.lg,
    width: '100%',
  },
  primary: {
    backgroundColor: designTokens.colors.primary,
    borderColor: designTokens.colors.primary,
    minHeight: designTokens.verified.dimensions.primaryButtonHeight,
  },
  secondary: {
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
  },
  ghost: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  danger: {
    backgroundColor: designTokens.colors.danger,
    borderColor: designTokens.colors.danger,
  },
  dark: {
    backgroundColor: designTokens.colors.authSurfaceRaised,
    borderColor: designTokens.colors.authSurfaceRaised,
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
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});
