import {
  ActivityIndicator,
  StyleSheet,
  View,
  type ActivityIndicatorProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { designTokens } from '@/src/theme/tokens';

export type LoadingIndicatorProps = {
  accessibilityLabel?: string;
  color?: ActivityIndicatorProps['color'];
  size?: ActivityIndicatorProps['size'];
  style?: StyleProp<ViewStyle>;
};

/** Uses the platform spinner normally, and a static progress mark for reduced motion. */
export function LoadingIndicator({
  accessibilityLabel = 'Loading',
  color = designTokens.colors.primary,
  size = 'small',
  style,
}: LoadingIndicatorProps) {
  const reduceMotion = useReducedMotion();

  if (!reduceMotion) {
    return (
      <ActivityIndicator
        accessibilityLabel={accessibilityLabel}
        color={color}
        size={size}
        style={style}
      />
    );
  }

  const indicatorSize = typeof size === 'number'
    ? size
    : size === 'large'
      ? designTokens.dimensions.loadingIndicatorLarge
      : designTokens.dimensions.loadingIndicatorSmall;

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
      style={[
        styles.staticIndicator,
        {
          borderColor: color,
          height: indicatorSize,
          width: indicatorSize,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  staticIndicator: {
    borderRadius: designTokens.radii.pill,
    borderWidth: designTokens.dimensions.loadingIndicatorBorderWidth,
  },
});
