import { useCallback, useEffect, useRef, useState } from 'react';

import { ProfileFailure } from '@/src/profile/errors';
import type { MyProfile, ProfileRepository, ProfileUpdate } from '@/src/profile/types';

function safeMessage(error: unknown): string {
  return error instanceof ProfileFailure
    ? error.message
    : 'Your private profile could not be reached. Check your connection and try again.';
}

export function useMyProfile(repository: ProfileRepository, enabled = true) {
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sequence = useRef(0);

  const reload = useCallback(async () => {
    const request = ++sequence.current;
    if (!enabled) {
      setProfile(null);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const loaded = await repository.getMyProfile();
      if (request === sequence.current) {
        setProfile(loaded);
      }
    } catch (caught) {
      if (request === sequence.current) {
        setProfile(null);
        setError(safeMessage(caught));
      }
    } finally {
      if (request === sequence.current) {
        setLoading(false);
      }
    }
  }, [enabled, repository]);

  useEffect(() => {
    const timer = setTimeout(() => void reload(), 0);
    return () => {
      clearTimeout(timer);
      sequence.current += 1;
    };
  }, [reload]);

  const update = useCallback(async (fields: ProfileUpdate) => {
    if (!enabled) {
      throw new ProfileFailure('NOT_AUTHENTICATED', 'Sign in again before saving your profile.');
    }
    const request = sequence.current;
    setSaving(true);
    setError(null);
    try {
      const updated = await repository.updateMyProfile(fields);
      if (request === sequence.current) {
        setProfile(updated);
      }
      return updated;
    } catch (caught) {
      setError(safeMessage(caught));
      throw caught;
    } finally {
      setSaving(false);
    }
  }, [enabled, repository]);

  return { profile, loading, saving, error, reload, update };
}
