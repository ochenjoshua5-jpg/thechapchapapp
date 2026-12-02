import { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { designTokens } from '@/src/theme/tokens';

export type SkeletonProps = {
  width?: ViewStyle['width'];
  height?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** A clipped shimmer placeholder that stays static when reduced motion is requested. */
export function Skeleton({
  width = '100%',
  height = designTokens.dimensions.skeletonHeight,
  style,
  accessibilityLabel = 'Loading content',
}: SkeletonProps) {
  const reduceMotion = useReducedMotion();
  const [shimmerPosition] = useState(() => new Animated.Value(0));

  useEffect(() => {
    shimmerPosition.stopAnimation();
    if (reduceMotion) {
      shimmerPosition.setValue(0);
      return undefined;
    }

    const travel = typeof width === 'number'
      ? width + designTokens.dimensions.shimmerWidth
      : designTokens.dimensions.shimmerTravel;
    shimmerPosition.setValue(-designTokens.dimensions.shimmerWidth);

    const shimmer = Animated.loop(Animated.timing(shimmerPosition, {
      toValue: travel,
      duration: designTokens.motion.duration.shimmer,
      easing: Easing.bezier(...designTokens.motion.easing.linear),
      useNativeDriver: Platform.OS !== 'web',
    }));
    shimmer.start();

    return () => shimmer.stop();
  }, [reduceMotion, shimmerPosition, width]);

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      style={[styles.clip, { width, height }, style]}
    >
      <View accessible={false} style={styles.base} />
      {!reduceMotion ? (
        <Animated.View
          accessible={false}
          pointerEvents="none"
          style={[
            styles.highlight,
            {
              opacity: designTokens.state.shimmerOpacity,
              transform: [{ translateX: shimmerPosition }],
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: {
    backgroundColor: designTokens.colors.skeletonBase,
    borderRadius: designTokens.radii.small,
    overflow: 'hidden',
  },
  base: {
    ...StyleSheet.absoluteFill,
    backgroundColor: designTokens.colors.skeletonBase,
  },
  highlight: {
    backgroundColor: designTokens.colors.skeletonHighlight,
    borderRadius: designTokens.radii.small,
    bottom: 0,
    position: 'absolute',
    top: 0,
    width: designTokens.dimensions.shimmerWidth,
  },
});
