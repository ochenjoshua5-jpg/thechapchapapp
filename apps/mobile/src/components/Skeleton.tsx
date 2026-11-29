import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type SkeletonProps = {
  width?: ViewStyle['width'];
  height?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** Static placeholder. Motion/shimmer is intentionally deferred. */
export function Skeleton({ width = '100%', height = 16, style, accessibilityLabel = 'Loading content' }: SkeletonProps) {
  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      style={[styles.skeleton, { width, height }, style]}
    />
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: designTokens.verified.colors.inputDefault,
    borderRadius: 8,
  },
});
