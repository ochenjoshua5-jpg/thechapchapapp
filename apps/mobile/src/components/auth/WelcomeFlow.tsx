import Svg, { Path } from 'react-native-svg';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { useAuth } from '@/src/auth/AuthProvider';
import { Button } from '@/src/components/Button';
import { designTokens } from '@/src/theme/tokens';

function BrandMark() {
  return (
    <View accessible accessibilityLabel="ChapChap" style={styles.mark}>
      <Svg width={64} height={64} viewBox="0 0 64 64" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Path d="M44 17a22 22 0 1 0 0 30l-7-7a12 12 0 1 1 0-16z" fill="#B578FF" />
        <Path d="M49 8l2.5 6.5L58 17l-6.5 2.5L49 26l-2.5-6.5L40 17l6.5-2.5z" fill="#2CE4CE" />
      </Svg>
    </View>
  );
}

export function WelcomeFlow() {
  const router = useRouter();
  const { restoreError, retryRestore } = useAuth();

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={styles.glowLarge} />
      <View pointerEvents="none" style={styles.glowSmall} />
      <View style={styles.container}>
        <View style={styles.hero}>
          <BrandMark />
          <Text accessibilityRole="header" style={styles.wordmark}>ChapChap</Text>
          <Text style={styles.tagline}>Your campus crew, all in one place.</Text>
        </View>

        <View style={styles.actions}>
          {restoreError ? (
            <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={styles.restoreNotice}>
              <Text style={styles.restoreText}>{restoreError}</Text>
              <Pressable accessibilityLabel="Retry session restore" accessibilityRole="button" onPress={() => void retryRestore()} style={styles.retryButton}>
                <Text style={styles.retryLabel}>Retry session restore</Text>
              </Pressable>
            </View>
          ) : null}
          <Button onPress={() => router.push('/auth/sign-up')} testID="welcome-join">
            Join ChapChap
          </Button>
          <Button onPress={() => router.push('/auth/sign-in')} variant="dark" testID="welcome-sign-in">
            I already have an account
          </Button>

        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: designTokens.provisional.colors.authCanvas,
    flex: 1,
    overflow: 'hidden',
  },
  glowLarge: {
    backgroundColor: designTokens.colors.primaryGlow,
    borderRadius: designTokens.radii.pill,
    height: 460,
    left: '4%',
    position: 'absolute',
    top: '10%',
    width: 460,
  },
  glowSmall: {
    backgroundColor: designTokens.colors.tealGlow,
    borderRadius: designTokens.radii.pill,
    height: 200,
    position: 'absolute',
    right: -110,
    top: '33%',
    width: 220,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: designTokens.spacing.xl,
    paddingVertical: designTokens.spacing.lg,
  },
  hero: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingBottom: designTokens.spacing.md,
  },
  mark: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.authCanvas,
    borderRadius: designTokens.radii.large,
    height: 84,
    justifyContent: 'center',
    marginBottom: designTokens.spacing.lg,
    position: 'relative',
    width: 84,
  },
  wordmark: {
    color: designTokens.provisional.colors.authForeground,
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -1.2,
  },
  tagline: {
    color: designTokens.colors.authTextSoft,
    fontSize: 16,
    fontWeight: '600',
    marginTop: designTokens.spacing.xs,
    textAlign: 'center',
  },
  actions: {
    gap: designTokens.spacing.md,
    paddingBottom: designTokens.spacing.md,
  },
  restoreNotice: {
    backgroundColor: designTokens.colors.authMuted,
    borderColor: designTokens.provisional.colors.accentCoral,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.md,
  },
  restoreText: {
    color: designTokens.provisional.colors.authForeground,
    lineHeight: 21,
  },
  retryButton: {
    alignSelf: 'flex-start',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    justifyContent: 'center',
  },
  retryLabel: {
    color: designTokens.colors.authTextSoft,
    fontWeight: '700',
  },
});
