import { Sparkles } from 'lucide-react-native';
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
  const { restoreError, retryRestore, demoLoginAvailable } = useAuth();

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
              <Pressable accessibilityRole="button" onPress={() => void retryRestore()} style={styles.retryButton}>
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
          {demoLoginAvailable ? (
            <View style={styles.devNote}>
              <Sparkles color={designTokens.provisional.colors.accentTeal} size={16} />
              <Text style={styles.devNoteText}>Development build · synthetic local account only</Text>
            </View>
          ) : (
            <Text style={styles.devNoteText}>Prototype access only · verification is not active</Text>
          )}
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
    backgroundColor: 'rgba(121, 87, 255, 0.18)',
    borderRadius: 500,
    height: 460,
    left: '4%',
    position: 'absolute',
    top: '10%',
    width: 460,
  },
  glowSmall: {
    backgroundColor: 'rgba(44, 228, 206, 0.09)',
    borderRadius: 240,
    height: 200,
    position: 'absolute',
    right: -110,
    top: '33%',
    width: 220,
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  hero: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 12,
  },
  mark: {
    alignItems: 'center',
    backgroundColor: '#170E25',
    borderRadius: 22,
    height: 84,
    justifyContent: 'center',
    marginBottom: 18,
    position: 'relative',
    width: 84,
  },
  markGlyph: {
    color: '#B578FF',
    fontSize: 52,
    fontWeight: '800',
    lineHeight: 60,
    marginTop: -8,
  },
  markPurpleDot: {
    backgroundColor: '#B578FF',
    borderRadius: 99,
    height: 8,
    position: 'absolute',
    right: 23,
    top: 25,
    width: 8,
  },
  markTealDot: {
    backgroundColor: designTokens.provisional.colors.accentTeal,
    borderRadius: 99,
    height: 7,
    position: 'absolute',
    right: 28,
    top: 47,
    width: 7,
  },
  markCoralDot: {
    backgroundColor: designTokens.provisional.colors.accentCoral,
    borderRadius: 99,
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
    color: '#E3DDF2',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  tagPills: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    marginTop: 26,
    maxWidth: 330,
  },
  tagPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
    borderRadius: 99,
    color: designTokens.provisional.colors.authForeground,
    fontSize: 12,
    fontWeight: '600',
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  tealDot: {
    color: designTokens.provisional.colors.accentTeal,
    fontSize: 9,
  },
  purpleDot: {
    color: '#C7B7FF',
    fontSize: 9,
  },
  coralDot: {
    color: designTokens.provisional.colors.accentCoral,
    fontSize: 9,
  },
  actions: {
    gap: 12,
    paddingBottom: 12,
  },
  restoreNotice: {
    backgroundColor: '#2C203B',
    borderColor: designTokens.provisional.colors.accentCoral,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
    padding: 14,
  },
  restoreText: {
    color: designTokens.provisional.colors.authForeground,
    lineHeight: 21,
  },
  retryButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  retryLabel: {
    color: '#D3C5FF',
    fontWeight: '700',
  },
  devNote: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 7,
    justifyContent: 'center',
    paddingTop: 2,
  },
  devNoteText: {
    color: designTokens.provisional.colors.authMuted,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});
