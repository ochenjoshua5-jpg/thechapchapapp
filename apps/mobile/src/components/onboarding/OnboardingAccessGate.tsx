import type { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StyleSheet, Text } from 'react-native';
import { Redirect } from 'expo-router';

import { Button } from '@/src/components/Button';
import { useOnboardingProgress } from '@/src/onboarding/useOnboardingProgress';
import type { OnboardingRepository } from '@/src/onboarding/types';
import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

type OnboardingAccessGateProps = {
  userId: string;
  children?: ReactNode;
  repository?: OnboardingRepository;
};

/** UI routing is supplementary; profile and verification authorization remains enforced by Postgres. */
export function OnboardingAccessGate({ userId, children, repository }: OnboardingAccessGateProps) {
  const progress = useOnboardingProgress(userId, repository);

  if (progress.loading) {
    return (
      <SafeAreaView style={styles.statusScreen}>
        <LoadingIndicator accessibilityLabel="Loading saved onboarding" color={designTokens.verified.colors.primary} size="large" />
        <Text style={styles.message}>Checking your saved onboarding progress…</Text>
      </SafeAreaView>
    );
  }

  if (progress.error || !progress.state) {
    return (
      <SafeAreaView style={styles.statusScreen}>
        <Text accessibilityRole="header" style={styles.heading}>We couldn’t check your progress</Text>
        <Text accessibilityRole="alert" style={styles.message}>{progress.error ?? 'Your onboarding state is unavailable.'}</Text>
        <Button onPress={() => void progress.reload()} testID="retry-onboarding-gate">Retry</Button>
      </SafeAreaView>
    );
  }

  if (!progress.state.isComplete) {
    return <Redirect href="/onboarding" />;
  }

  if (children) {
    return <>{children}</>;
  }
  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  statusScreen: {
    alignItems: 'center',
    backgroundColor: designTokens.provisional.colors.canvas,
    flex: 1,
    gap: designTokens.spacing.lg,
    justifyContent: 'center',
    padding: designTokens.spacing.xxl,
  },
  heading: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  message: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
});
