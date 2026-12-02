import { StyleSheet, Text, View } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type OfflineBannerProps = {
  isOffline: boolean;
  message?: string;
};

/** Pure presentation; the caller owns connectivity detection and state. */
export function OfflineBanner({ isOffline, message = 'You appear to be offline.' }: OfflineBannerProps) {
  if (!isOffline) {
    return null;
  }

  return (
    <View
      accessible
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={styles.banner}
    >
      <Text allowFontScaling style={styles.message}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: designTokens.verified.colors.disabled,
    borderColor: designTokens.verified.colors.error,
    borderRadius: designTokens.provisional.dimensions.controlRadius,
    borderWidth: 1,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  message: {
    color: designTokens.provisional.colors.foreground,
  },
});
