import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { backendRepository as defaultBackendRepository } from '@/src/backend/runtime';
import type { BackendRepository, CampusOption, InterestOption } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { AgeConsentGate } from '@/src/components/onboarding/AgeConsentGate';
import { CampusSelect } from '@/src/components/onboarding/CampusSelect';
import { InterestPicker } from '@/src/components/onboarding/InterestPicker';
import { PrivacySetup } from '@/src/components/onboarding/PrivacySetup';
import { ProfileSetup } from '@/src/components/onboarding/ProfileSetup';
import { WelcomeComplete } from '@/src/components/onboarding/WelcomeComplete';
import { onboardingRepository as defaultOnboardingRepository } from '@/src/onboarding/runtime';
import { OnboardingFailure } from '@/src/onboarding/errors';
import { useOnboardingProgress } from '@/src/onboarding/useOnboardingProgress';
import type { OnboardingFields, OnboardingRepository, OnboardingStep } from '@/src/onboarding/types';
import { ONBOARDING_CONSENT_VERSION } from '@/src/onboarding/types';
import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

type OnboardingFlowProps = {
  userId: string;
  repository?: OnboardingRepository;
  catalogueRepository?: BackendRepository;
};

function safeActionError(error: unknown): string {
  return error instanceof OnboardingFailure
    ? error.message
    : 'Your changes could not be saved. Check your connection and try again.';
}

function ProgressLoading() {
  return (
    <SafeAreaView style={styles.statusScreen}>
      <LoadingIndicator accessibilityLabel="Loading onboarding" color={designTokens.verified.colors.primary} size="large" />
      <Text style={styles.statusText}>Loading your saved progress…</Text>
    </SafeAreaView>
  );
}

function ProgressError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <SafeAreaView style={styles.statusScreen}>
      <Text accessibilityRole="header" style={styles.errorHeading}>Your progress is safe</Text>
      <Text accessibilityRole="alert" style={styles.statusText}>{message}</Text>
      <Button onPress={onRetry} testID="retry-onboarding-progress">Retry</Button>
    </SafeAreaView>
  );
}

export function OnboardingFlow({
  userId,
  repository = defaultOnboardingRepository,
  catalogueRepository = defaultBackendRepository,
}: OnboardingFlowProps) {
  const router = useRouter();
  const progress = useOnboardingProgress(userId, repository);
  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [interests, setInterests] = useState<InterestOption[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const catalogSequence = useRef(0);

  const loadCatalog = useCallback(async () => {
    const request = ++catalogSequence.current;
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const [nextCampuses, nextInterests] = await Promise.all([
        catalogueRepository.getCampuses(),
        catalogueRepository.getInterests(),
      ]);
      if (request === catalogSequence.current) {
        setCampuses(nextCampuses);
        setInterests(nextInterests);
      }
    } catch {
      if (request === catalogSequence.current) {
        setCampuses([]);
        setInterests([]);
        setCatalogError('Campus and interest options are unavailable. Retry to continue.');
      }
    } finally {
      if (request === catalogSequence.current) {
        setCatalogLoading(false);
      }
    }
  }, [catalogueRepository]);

  useEffect(() => {
    const timer = setTimeout(() => void loadCatalog(), 0);
    return () => {
      clearTimeout(timer);
      catalogSequence.current += 1;
    };
  }, [loadCatalog]);

  const saveStep = (nextStep: OnboardingStep, fields: OnboardingFields = {}) => {
    setActionError(null);
    void progress.saveStep(nextStep, fields).catch((error: unknown) => {
      setActionError(safeActionError(error));
    });
  };

  const goBack = (step: OnboardingStep, fields: OnboardingFields = {}) => saveStep(step, fields);

  const finish = () => {
    setActionError(null);
    void progress.complete()
      .then(() => router.replace('/(tabs)'))
      .catch((error: unknown) => setActionError(safeActionError(error)));
  };

  if (progress.loading) {
    return <ProgressLoading />;
  }
  if (progress.error || !progress.state) {
    return <ProgressError message={progress.error ?? 'Your onboarding state is unavailable.'} onRetry={() => void progress.reload()} />;
  }
  if (progress.state.isComplete) {
    return <Redirect href="/(tabs)" />;
  }

  const state = progress.state;
  const error = actionError ?? catalogError;

  switch (state.step) {
    case 'campus':
      return (
        <CampusSelect
          campuses={campuses}
          error={error}
          loading={progress.saving || catalogLoading}
          onContinue={(campusSlug) => saveStep('age-consent', { campusSlug })}
          onRetryCatalog={() => void loadCatalog()}
          selectedCampus={state.campusSlug}
        />
      );
    case 'age-consent':
      return (
        <AgeConsentGate
          error={actionError}
          loading={progress.saving}
          onBack={() => goBack('campus')}
          onContinue={() => saveStep('profile', {
            consentState: 'accepted',
            consentVersion: ONBOARDING_CONSENT_VERSION,
          })}
          previouslyAccepted={state.consentState === 'accepted' && state.consentVersion === ONBOARDING_CONSENT_VERSION}
        />
      );
    case 'profile':
      return (
        <ProfileSetup
          error={actionError}
          initialBio={state.bio}
          initialDisplayName={state.displayName}
          initialPronouns={state.pronouns}
          loading={progress.saving}
          onBack={() => goBack('age-consent')}
          onContinue={(fields) => saveStep('interests', fields)}
        />
      );
    case 'interests':
      return (
        <InterestPicker
          error={error}
          initialSelection={state.interestSlugs}
          interests={interests}
          loading={progress.saving || catalogLoading}
          onBack={() => goBack('profile')}
          onContinue={(interestSlugs) => saveStep('privacy', { interestSlugs })}
          onRetryCatalog={() => void loadCatalog()}
        />
      );
    case 'privacy':
      return (
        <PrivacySetup
          error={actionError}
          initialVisibility={state.profileVisibility}
          loading={progress.saving}
          onBack={() => goBack('interests', { interestSlugs: state.interestSlugs })}
          onContinue={(profileVisibility) => saveStep('welcome', { profileVisibility })}
        />
      );
    case 'welcome': {
      const campusName = campuses.find((campus) => campus.slug === state.campusSlug)?.label ?? 'Campus not selected';
      return (
        <WelcomeComplete
          campusName={campusName}
          displayName={state.displayName ?? 'friend'}
          error={actionError}
          loading={progress.saving}
          onBack={() => goBack('privacy', { profileVisibility: state.profileVisibility })}
          onContinue={finish}
        />
      );
    }
  }

  // The database parser already validates this union; this fallback is defensive for future route changes.
  return <ProgressError message="This onboarding step is not supported." onRetry={() => void progress.reload()} />;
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
  statusText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  errorHeading: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 22,
    fontWeight: '800',
  },
});
