import { useCallback, useEffect, useRef, useState } from 'react';

import { onboardingRepository as defaultRepository } from '@/src/onboarding/runtime';
import { OnboardingFailure } from '@/src/onboarding/errors';
import type { OnboardingRepository, OnboardingState, OnboardingStep, OnboardingFields } from '@/src/onboarding/types';

function safeMessage(error: unknown): string {
  return error instanceof OnboardingFailure
    ? error.message
    : 'Your onboarding progress could not be reached. Check your connection and try again.';
}

export function useOnboardingProgress(
  userId: string | null,
  repository: OnboardingRepository = defaultRepository,
) {
  const [state, setState] = useState<OnboardingState | null>(null);
  const [loading, setLoading] = useState(Boolean(userId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sequence = useRef(0);

  const reload = useCallback(async () => {
    const request = ++sequence.current;
    if (!userId) {
      setState(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const loaded = await repository.getState(userId);
      if (request === sequence.current) {
        setState(loaded);
      }
    } catch (caught) {
      if (request === sequence.current) {
        setState(null);
        setError(safeMessage(caught));
      }
    } finally {
      if (request === sequence.current) {
        setLoading(false);
      }
    }
  }, [repository, userId]);

  useEffect(() => {
    const timer = setTimeout(() => void reload(), 0);
    return () => {
      clearTimeout(timer);
      sequence.current += 1;
    };
  }, [reload]);

  const saveStep = useCallback(async (nextStep: OnboardingStep, fields: OnboardingFields = {}) => {
    if (!userId) {
      throw new OnboardingFailure('UNAVAILABLE', 'Sign in to save your onboarding progress.');
    }
    const request = sequence.current;
    setSaving(true);
    setError(null);
    try {
      const saved = await repository.saveStep(userId, { nextStep, fields });
      if (request === sequence.current) {
        setState(saved);
      }
      return saved;
    } finally {
      setSaving(false);
    }
  }, [repository, userId]);

  const complete = useCallback(async () => {
    if (!userId) {
      throw new OnboardingFailure('UNAVAILABLE', 'Sign in to finish onboarding.');
    }
    const request = sequence.current;
    setSaving(true);
    setError(null);
    try {
      const saved = await repository.complete(userId);
      if (request === sequence.current) {
        setState(saved);
      }
      return saved;
    } finally {
      setSaving(false);
    }
  }, [repository, userId]);

  return { state, loading, saving, error, reload, saveStep, complete };
}
