import { StyleSheet, Text, View } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type ToastProps = {
  message: string;
  testID?: string;
};

/** Presentational only: callers decide when this notice is rendered or removed. */
export function Toast({ message, testID }: ToastProps) {
  return (
    <View
      accessible
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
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
    backgroundColor: designTokens.verified.colors.toastBackground,
    borderRadius: designTokens.verified.dimensions.pillRadius,
    maxWidth: '100%',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  message: {
    color: designTokens.verified.colors.white,
    textAlign: 'center',
  },
});
