import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import type { OnboardingStep } from '@/src/onboarding/types';

import { Button } from '@/src/components/Button';
import { designTokens } from '@/src/theme/tokens';

const STEP_LABELS: Record<OnboardingStep, string> = {
  campus: 'CAMPUS',
  'age-consent': 'AGE & CONSENT',
  profile: 'PROFILE',
  interests: 'INTERESTS',
  privacy: 'PRIVACY',
  welcome: 'READY',
};

type OnboardingPageProps = {
  step: OnboardingStep;
  title: string;
  description: string;
  onBack?: () => void;
  onContinue: () => void;
  continueLabel: string;
  continueDisabled?: boolean;
  loading?: boolean;
  error?: string | null;
  children?: ReactNode;
};

export function OnboardingPage({
  step,
  title,
  description,
  onBack,
  onContinue,
  continueLabel,
  continueDisabled = false,
  loading = false,
  error,
  children,
}: OnboardingPageProps) {
  const stepIndex = step === 'profile' || step === 'campus' ? 0 : step === 'interests' ? 1 : 2;
  const displaySteps = ['profile', 'interests', 'privacy'];

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.topBar}>
        {onBack ? (
          <Pressable
            accessibilityLabel="Go back one onboarding step"
            accessibilityRole="button"
            hitSlop={10}
            onPress={onBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          >
            <ArrowLeft color={designTokens.provisional.colors.foreground} size={22} />
          </Pressable>
        ) : (
          <View style={styles.backSpacer} />
        )}
        <Text style={styles.brand}>CHAPCHAP · YOUR SPACE</Text>
        <View style={styles.backSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.page}>
          <View accessible accessibilityLabel={`Step ${stepIndex + 1} of ${displaySteps.length}`} style={styles.progressWrap}>
            <View style={styles.progressBars}>
              {displaySteps.map((item, index) => (
                <View
                  key={item}
                  style={[styles.progressBar, index <= stepIndex && styles.progressBarActive]}
                />
              ))}
            </View>
            <Text style={styles.stepLabel}>
              STEP {stepIndex + 1} OF {displaySteps.length} · {STEP_LABELS[step]}
            </Text>
          </View>

          <View style={styles.headingBlock}>
            <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
            <Text style={styles.description}>{description}</Text>
          </View>

          {children}

          {error ? (
            <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.errorText}>
              {error}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <Button
              disabled={continueDisabled}
              loading={loading}
              onPress={onContinue}
              style={styles.continueButton}
              testID={`onboarding-continue-${step}`}
            >
              {continueLabel}
            </Button>
            <Text style={styles.footerNote}>Your progress is saved to this account as you continue.</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: designTokens.provisional.colors.canvas,
    flex: 1,
  },
  topBar: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 58,
    paddingHorizontal: designTokens.spacing.lg,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: designTokens.radii.large,
    height: designTokens.dimensions.iconButtonSize,
    justifyContent: 'center',
    width: designTokens.dimensions.iconButtonSize,
  },
  backSpacer: {
    height: 44,
    width: 44,
  },
  pressed: {
    opacity: 0.68,
  },
  brand: {
    color: designTokens.verified.colors.primary,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: designTokens.spacing.xl,
  },
  page: {
    alignSelf: 'center',
    gap: designTokens.spacing.xxl,
    maxWidth: 540,
    paddingHorizontal: designTokens.spacing.xxl,
    paddingTop: designTokens.spacing.md,
    width: '100%',
  },
  progressWrap: {
    gap: designTokens.spacing.sm,
  },
  progressBars: {
    flexDirection: 'row',
    gap: designTokens.spacing.xs,
  },
  progressBar: {
    backgroundColor: designTokens.colors.surfaceSubtle,
    borderRadius: designTokens.radii.pill,
    flex: 1,
    height: 5,
  },
  progressBarActive: {
    backgroundColor: designTokens.verified.colors.primary,
  },
  stepLabel: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  headingBlock: {
    gap: designTokens.spacing.sm,
  },
  heading: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 29,
    fontWeight: '800',
    letterSpacing: -0.6,
    lineHeight: 36,
  },
  description: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 15,
    lineHeight: 23,
  },
  errorText: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderRadius: designTokens.radii.control,
    color: designTokens.colors.dangerStrong,
    lineHeight: 20,
    padding: designTokens.spacing.md,
  },
  actions: {
    gap: designTokens.spacing.sm,
    marginTop: designTokens.spacing.sm,
  },
  continueButton: {
    borderRadius: designTokens.radii.card,
    minHeight: 56,
  },
  footerNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
