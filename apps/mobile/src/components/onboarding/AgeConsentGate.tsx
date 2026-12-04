import { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { OnboardingPage } from '@/src/components/onboarding/OnboardingPage';
import { designTokens } from '@/src/theme/tokens';

type AgeConsentGateProps = {
  initialVisibility: 'restricted' | 'campus';
  hasCampus: boolean;
  onContinue: (visibility: 'restricted' | 'campus') => void;
  onBack: () => void;
  loading?: boolean;
  error?: string | null;
};

export function AgeConsentGate({ initialVisibility, hasCampus, onContinue, onBack, loading = false, error }: AgeConsentGateProps) {
  const [accepted, setAccepted] = useState(false);
  const [showDiscovery, setShowDiscovery] = useState(hasCampus && initialVisibility === 'campus');

  return (
    <OnboardingPage
      continueDisabled={!accepted}
      continueLabel="Finish setup →"
      error={error}
      loading={loading}
      onBack={onBack}
      onContinue={() => onContinue(hasCampus && showDiscovery ? 'campus' : 'restricted')}
      step="privacy"
      title="Community guidelines"
      description="ChapChap is intended for ages 17–20. This prototype does not check anyone’s age or eligibility."
    >
      <View style={styles.noticeCard}>
        <Text style={styles.noticeHeading}>A few things to know</Text>
        <View style={styles.bulletRow}>
          <Text accessibilityElementsHidden style={styles.bullet}>•</Text>
          <Text style={styles.bulletCopy}>Your date of birth is not requested</Text>
        </View>
        <View style={styles.bulletRow}>
          <Text accessibilityElementsHidden style={styles.bullet}>•</Text>
          <Text style={styles.bulletCopy}>Phone number, student ID, guardian details, and school roster evidence are not requested</Text>
        </View>
        <View style={styles.bulletRow}>
          <Text accessibilityElementsHidden style={styles.bullet}>•</Text>
          <Text style={styles.bulletCopy}>No school or identity verification workflow is used in this app yet.</Text>
        </View>
      </View>

      <Text style={styles.detailCopy}>
        Your campus choice, the profile details you enter, your privacy setting, and acceptance of this notice are saved to this account. You can keep your profile restricted.
      </Text>

      <Pressable
        accessibilityLabel="I have read and agree to this onboarding notice"
        accessibilityRole="checkbox"
        accessibilityState={{ checked: accepted }}
        onPress={() => setAccepted((value) => !value)}
        style={({ pressed }) => [styles.consentRow, accepted && styles.consentRowSelected, pressed && styles.pressed]}
        testID="onboarding-consent-checkbox"
      >
        <View style={[styles.checkbox, accepted && styles.checkboxSelected]}>
          {accepted ? <Text style={styles.checkmark}>✓</Text> : null}
        </View>
        <Text style={styles.consentText}>I confirm I am 17–20 and have read and agree to this notice.</Text>
      </Pressable>
      <Text style={styles.detailCopy}>Be kind, no harassment, and protect your privacy. Don’t share someone else’s personal information.</Text>
      <View style={styles.noticeCard}>
        <Text style={styles.noticeHeading}>Show me in Mukwanos discovery</Text>
        <Text style={styles.detailCopy}>{hasCampus ? 'Off by default. If enabled, eligible people at your campus can discover your display name. You can change this later.' : 'Choose a campus to enable campus discovery. You can continue without one.'}</Text>
        <Switch accessibilityLabel="Show me in Mukwanos discovery" disabled={!hasCampus} value={hasCampus && showDiscovery} onValueChange={setShowDiscovery} />
      </View>
    </OnboardingPage>
  );
}

const styles = StyleSheet.create({
  noticeCard: {
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.card,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
  },
  noticeHeading: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: designTokens.spacing.xxs,
  },
  bulletRow: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  bullet: {
    color: designTokens.verified.colors.primary,
    fontSize: 18,
    fontWeight: '800',
    lineHeight: 21,
  },
  bulletCopy: {
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    fontSize: 14,
    lineHeight: 21,
  },
  detailCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 14,
    lineHeight: 21,
  },
  consentRow: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.borderSubtle,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 64,
    padding: designTokens.spacing.md,
  },
  consentRowSelected: {
    borderColor: designTokens.verified.colors.primary,
  },
  pressed: {
    opacity: 0.78,
  },
  checkbox: {
    alignItems: 'center',
    borderColor: designTokens.colors.border,
    borderRadius: designTokens.radii.small,
    borderWidth: 2,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  checkboxSelected: {
    backgroundColor: designTokens.verified.colors.primary,
    borderColor: designTokens.verified.colors.primary,
  },
  checkmark: {
    color: designTokens.colors.white,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 17,
  },
  consentText: {
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 21,
  },
  versionText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    textAlign: 'right',
  },
});
