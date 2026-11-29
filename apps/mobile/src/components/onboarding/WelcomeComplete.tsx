import { Sparkles } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { OnboardingPage } from '@/src/components/onboarding/OnboardingPage';
import { designTokens } from '@/src/theme/tokens';

type WelcomeCompleteProps = {
  displayName: string;
  campusName: string;
  onContinue: () => void;
  onBack: () => void;
  loading?: boolean;
  error?: string | null;
};

export function WelcomeComplete({
  displayName,
  campusName,
  onContinue,
  onBack,
  loading = false,
  error,
}: WelcomeCompleteProps) {
  return (
    <OnboardingPage
      continueLabel="Continue to ChapChap →"
      error={error}
      loading={loading}
      onBack={onBack}
      onContinue={onContinue}
      step="welcome"
      title={`Welcome, ${displayName || 'friend'}!`}
      description="Your onboarding details are saved for this account."
    >
      <View style={styles.celebration}>
        <View style={styles.sparkleCircle}>
          <Sparkles color="#FFFFFF" size={34} />
        </View>
        <Text style={styles.celebrationTitle}>You’re all set to explore</Text>
        <Text style={styles.celebrationCopy}>This is a prototype welcome screen, not a school verification result.</Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.bullet}><Text style={styles.tick}>✓</Text></View>
          <Text style={styles.summaryLabel}>Campus</Text>
          <Text style={styles.summaryValue} testID="welcome-campus">{campusName}</Text>
        </View>
        <View style={styles.summaryRow}>
          <View style={styles.pendingDot} />
          <Text style={styles.summaryLabel}>School verification</Text>
          <Text style={styles.pendingValue} testID="verification-status">Pending</Text>
        </View>
      </View>

      <View accessibilityRole="text" style={styles.pendingNotice}>
        <Text style={styles.pendingNoticeTitle}>Verification is not available</Text>
        <Text style={styles.pendingNoticeCopy}>
          There is no authorized school workflow in this prototype. Your status stays pending; no verified badge is shown.
        </Text>
      </View>
    </OnboardingPage>
  );
}

const styles = StyleSheet.create({
  celebration: {
    alignItems: 'center',
    backgroundColor: '#F3F0FF',
    borderRadius: 22,
    gap: 11,
    padding: 24,
  },
  sparkleCircle: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.primary,
    borderRadius: 38,
    height: 76,
    justifyContent: 'center',
    width: 76,
  },
  celebrationTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  celebrationCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderColor: '#ECE9F3',
    borderRadius: 18,
    borderWidth: 1,
    gap: 17,
    padding: 17,
  },
  summaryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  bullet: {
    alignItems: 'center',
    backgroundColor: '#E1F8F1',
    borderRadius: 12,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  tick: {
    color: '#087F74',
    fontSize: 14,
    fontWeight: '800',
  },
  pendingDot: {
    backgroundColor: '#8C78D7',
    borderRadius: 6,
    height: 12,
    marginHorizontal: 6,
    width: 12,
  },
  summaryLabel: {
    color: designTokens.provisional.colors.mutedForeground,
    flex: 1,
    fontSize: 13,
  },
  summaryValue: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '700',
  },
  pendingValue: {
    color: '#5A4B9E',
    fontSize: 14,
    fontWeight: '700',
  },
  pendingNotice: {
    backgroundColor: '#F4F1FF',
    borderRadius: 14,
    gap: 5,
    padding: 14,
  },
  pendingNoticeTitle: {
    color: '#57439E',
    fontSize: 13,
    fontWeight: '700',
  },
  pendingNoticeCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
});
