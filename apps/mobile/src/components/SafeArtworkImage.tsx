import { Sparkles } from 'lucide-react-native';
import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useState } from 'react';

import { designTokens } from '@/src/theme/tokens';

type SafeArtworkImageProps = {
  source: ImageSourcePropType;
  accessibilityLabel: string;
  fallbackColor?: string;
  style?: StyleProp<ViewStyle>;
  testID: string;
};

/**
 * Bundled artwork stays available offline. If decoding still fails on a device,
 * keep the visual slot intact and replace the image with a branded illustration.
 */
export function SafeArtworkImage(props: SafeArtworkImageProps) {
  const sourceKey = typeof props.source === 'number'
    ? props.source
    : JSON.stringify(props.source) ?? 'unknown-source';

  return <SafeArtworkImageInstance key={sourceKey} {...props} />;
}

function SafeArtworkImageInstance({
  source,
  accessibilityLabel,
  fallbackColor = designTokens.colors.artwork.genericFallback,
  style,
  testID,
}: SafeArtworkImageProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <View
        accessible
        accessibilityLabel={`${accessibilityLabel} — illustration fallback`}
        accessibilityRole="image"
        style={[styles.fallback, { backgroundColor: fallbackColor }, style]}
        testID={`${testID}-fallback`}
      >
        <View style={styles.fallbackHalo} />
        <View style={styles.fallbackIcon}>
          <Sparkles color={designTokens.verified.colors.primary} size={24} strokeWidth={1.9} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.frame, style]}>
      <Image
        accessible
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="image"
        resizeMode="cover"
        source={source}
        style={StyleSheet.absoluteFill}
        testID={testID}
        onError={() => setHasError(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    position: 'relative',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  fallbackHalo: {
    backgroundColor: designTokens.colors.glassHighlight,
    borderRadius: designTokens.radii.pill,
    height: 94,
    position: 'absolute',
    right: -23,
    top: -26,
    width: 94,
  },
  fallbackIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.glassSurface,
    borderRadius: designTokens.radii.pill,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
});
