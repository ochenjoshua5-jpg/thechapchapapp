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
      <Text accessibilityElementsHidden style={styles.markGlyph}>b</Text>
      <View style={styles.markPurpleDot} />
      <View style={styles.markTealDot} />
      <View style={styles.markCoralDot} />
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
          <Text style={styles.tagline}>Find your people. Build community.</Text>
          <View style={styles.tagPills}>
            <Text style={styles.tagPill}><Text style={styles.tealDot}>●</Text> Local-first</Text>
            <Text style={styles.tagPill}><Text style={styles.purpleDot}>●</Text> Email & password</Text>
            <Text style={styles.tagPill}><Text style={styles.coralDot}>●</Text> No paid SMS</Text>
          </View>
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
          <Button onPress={() => router.push('/auth/method')} testID="welcome-join">
            Jangu, join ChapChap →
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
  markGlyph: {
    color: designTokens.colors.accentLavender,
    fontSize: 52,
    fontWeight: '800',
    lineHeight: 60,
    marginTop: -8,
  },
  markPurpleDot: {
    backgroundColor: designTokens.colors.accentLavender,
    borderRadius: designTokens.radii.pill,
    height: 8,
    position: 'absolute',
    right: 23,
    top: 25,
    width: 8,
  },
  markTealDot: {
    backgroundColor: designTokens.provisional.colors.accentTeal,
    borderRadius: designTokens.radii.pill,
    height: 7,
    position: 'absolute',
    right: 28,
    top: 47,
    width: 7,
  },
  markCoralDot: {
    backgroundColor: designTokens.provisional.colors.accentCoral,
    borderRadius: designTokens.radii.pill,
    height: 5,
    position: 'absolute',
    right: 21,
    top: 34,
    width: 5,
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
  tagPills: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
    justifyContent: 'center',
    marginTop: designTokens.spacing.xxl,
    maxWidth: 330,
  },
  tagPill: {
    backgroundColor: designTokens.colors.authGlass,
    borderRadius: designTokens.radii.pill,
    color: designTokens.provisional.colors.authForeground,
    fontSize: 12,
    fontWeight: '600',
    overflow: 'hidden',
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  tealDot: {
    color: designTokens.provisional.colors.accentTeal,
    fontSize: 9,
  },
  purpleDot: {
    color: designTokens.colors.accentLavenderSoft,
    fontSize: 9,
  },
  coralDot: {
    color: designTokens.provisional.colors.accentCoral,
    fontSize: 9,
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
