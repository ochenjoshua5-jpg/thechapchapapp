import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { backendRepository as defaultBackendRepository } from '@/src/backend/runtime';
import type { BackendRepository, CampusOption, InterestOption } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { AgeConsentGate } from '@/src/components/onboarding/AgeConsentGate';
import { InterestPicker } from '@/src/components/onboarding/InterestPicker';
import { ProfileSetup } from '@/src/components/onboarding/ProfileSetup';
import { onboardingRepository as defaultOnboardingRepository } from '@/src/onboarding/runtime';
import { OnboardingFailure } from '@/src/onboarding/errors';
import { useOnboardingProgress } from '@/src/onboarding/useOnboardingProgress';
import type { OnboardingFields, OnboardingRepository } from '@/src/onboarding/types';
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
  const [page, setPage] = useState<'profile' | 'interests' | 'guidelines' | null>(null);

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

  const saveAndMove = async (fields: OnboardingFields, nextPage: 'profile' | 'interests' | 'guidelines') => {
    setActionError(null);
    try {
      // The legacy step name allows a draft without recording consent prematurely.
      await progress.saveStep('age-consent', fields);
      setPage(nextPage);
    } catch (error) { setActionError(safeActionError(error)); }
  };

  const finish = async (visibility: 'restricted' | 'campus') => {
    setActionError(null);
    try {
      await progress.saveStep('welcome', {
        profileVisibility: visibility,
        consentState: 'accepted', consentVersion: ONBOARDING_CONSENT_VERSION,
      });
      await progress.complete();
      router.replace('/(tabs)');
    } catch (error) { setActionError(safeActionError(error)); }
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

  const currentPage = page ?? (
    state.step === 'campus' || state.step === 'profile' ? 'profile'
      : state.step === 'interests' ? 'interests'
      : state.step === 'age-consent' ? (state.displayName ? (state.interestSlugs.length ? 'guidelines' : 'interests') : 'profile')
      : 'guidelines'
  );
  if (currentPage === 'profile') {
    return <ProfileSetup campuses={campuses} initialCampus={state.campusSlug}
      initialBio={state.bio} initialDisplayName={state.displayName} initialPronouns={state.pronouns}
      error={error} loading={progress.saving || catalogLoading}
      onContinue={(fields) => void saveAndMove(fields, 'interests')} />;
  }
  if (currentPage === 'interests') {
    return <InterestPicker interests={interests} initialSelection={state.interestSlugs} error={error}
      loading={progress.saving || catalogLoading} onBack={() => setPage('profile')}
      onContinue={(interestSlugs) => void saveAndMove({ interestSlugs }, 'guidelines')}
      onRetryCatalog={() => void loadCatalog()} />;
  }
  return <AgeConsentGate error={actionError} loading={progress.saving}
    initialVisibility={state.profileVisibility} hasCampus={state.campusSlug !== null}
    onBack={() => setPage('interests')} onContinue={(visibility) => void finish(visibility)} />;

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
