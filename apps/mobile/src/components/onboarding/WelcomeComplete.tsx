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
          <Sparkles color={designTokens.colors.white} size={34} />
        </View>
        <Text style={styles.celebrationTitle}>You’re all set to explore</Text>
        <Text style={styles.celebrationCopy}>Your onboarding is complete. Community content is reviewed before it appears.</Text>
      </View>

      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <View style={styles.bullet}><Text style={styles.tick}>✓</Text></View>
          <Text style={styles.summaryLabel}>Campus</Text>
          <Text style={styles.summaryValue} testID="welcome-campus">{campusName}</Text>
        </View>
        <View style={styles.summaryRow}>
          <View style={styles.pendingDot} />
          <Text style={styles.summaryLabel}>Community access</Text>
          <Text style={styles.pendingValue} testID="community-access-status">Approved content only</Text>
        </View>
      </View>

      <View accessibilityRole="text" style={styles.pendingNotice}>
        <Text style={styles.pendingNoticeTitle}>Before you post</Text>
        <Text style={styles.pendingNoticeCopy}>
          Share only information you are comfortable with. Report anything that makes you feel unsafe.
        </Text>
      </View>
    </OnboardingPage>
  );
}

const styles = StyleSheet.create({
  celebration: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.large,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.xxl,
  },
  sparkleCircle: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.primary,
    borderRadius: designTokens.radii.pill,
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
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.borderSubtle,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.lg,
    padding: designTokens.spacing.lg,
  },
  summaryRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  bullet: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.successSurface,
    borderRadius: designTokens.radii.control,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  tick: {
    color: designTokens.colors.success,
    fontSize: 14,
    fontWeight: '800',
  },
  pendingDot: {
    backgroundColor: designTokens.colors.primaryStrong,
    borderRadius: designTokens.radii.small,
    height: 12,
    marginHorizontal: designTokens.spacing.xs,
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
    color: designTokens.colors.primaryDeep,
    fontSize: 14,
    fontWeight: '700',
  },
  pendingNotice: {
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.control,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.md,
  },
  pendingNoticeTitle: {
    color: designTokens.colors.primaryDeep,
    fontSize: 13,
    fontWeight: '700',
  },
  pendingNoticeCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
});
