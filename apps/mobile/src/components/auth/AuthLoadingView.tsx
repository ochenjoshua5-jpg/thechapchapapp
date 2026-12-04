import { Image, Platform, StyleSheet, Text, View, useWindowDimensions, type ImageStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

// Same photo and background colour as the native splash (app.json), so the hand-off feels seamless.
const splashImage = require('../../../assets/images/splash.jpg');
const SPLASH_BACKGROUND = '#49535E';

/**
 * Shown while the saved session is restored. The photo fills phones and tall screens,
 * and fits whole on landscape screens so nothing is cropped away.
 */
export function AuthLoadingView() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const isLandscape = width > height;
  // On web, keep the child in frame when a tall photo is cropped to a phone's width.
  const focalPoint = Platform.OS === 'web' ? ({ objectPosition: '70% 50%' } as unknown as ImageStyle) : undefined;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="ChapChap is loading."
      style={[styles.root, { backgroundColor: SPLASH_BACKGROUND }]}
    >
      <StatusBar style="light" />
      <Image
        accessibilityIgnoresInvertColors
        resizeMode={isLandscape ? 'contain' : 'cover'}
        source={splashImage}
        style={[styles.photo, !isLandscape && focalPoint]}
      />
      <View style={[styles.wordmarkWrap, { paddingBottom: insets.bottom + designTokens.spacing.lg }]}>
        <View style={styles.wordmarkBar}>
          <Text style={styles.wordmark}>ChapChap</Text>
          <LoadingIndicator accessibilityLabel="Loading" color="#FFFFFF" size="small" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  photo: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  wordmarkWrap: {
    alignItems: 'center',
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
  },
  wordmarkBar: {
    alignItems: 'center',
    backgroundColor: 'rgba(20, 24, 30, 0.55)',
    borderRadius: 999,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    paddingHorizontal: designTokens.spacing.xl,
    paddingVertical: designTokens.spacing.md,
  },
  wordmark: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
