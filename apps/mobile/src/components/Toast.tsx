import { StyleSheet, Text, View } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type ToastProps = {
  message: string;
  testID?: string;
};

/** Presentational only: callers decide when this polite, non-blocking notice is shown. */
export function Toast({ message, testID }: ToastProps) {
  return (
    <View
      accessible
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      pointerEvents="none"
      style={styles.toast}
      testID={testID}
    >
      <Text allowFontScaling style={styles.message}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  toast: {
    alignSelf: 'center',
    backgroundColor: designTokens.colors.toastBackground,
    borderColor: designTokens.colors.toastBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    elevation: designTokens.elevation.toast,
    maxWidth: '100%',
    paddingHorizontal: designTokens.spacing.lg,
    paddingVertical: designTokens.spacing.sm,
    shadowColor: designTokens.colors.foreground,
    shadowOffset: { width: 0, height: designTokens.spacing.xs / 2 },
    shadowOpacity: 0.08,
    shadowRadius: designTokens.spacing.sm,
  },
  message: {
    color: designTokens.colors.toastForeground,
    lineHeight: 20,
    textAlign: 'center',
  },
});
