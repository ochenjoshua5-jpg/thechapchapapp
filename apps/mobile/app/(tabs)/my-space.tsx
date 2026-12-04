import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/src/auth';
import { mapAuthError } from '@/src/auth/errors';
import { notificationsRepository, profileRepository } from '@/src/backend/runtime';
import { ProfileOverviewScreen } from '@/src/components/profile/ProfileOverviewScreen';

export default function MySpaceRoute() {
  const router = useRouter();
  const { mode, session, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  useFocusEffect(useCallback(() => {
    let isActive = true;
    const canReadNotices = (mode === 'demo' && session?.isDemo === true && notificationsRepository.mode === 'demo')
      || ((mode === 'supabase' || mode === 'local-supabase') && session !== null && session.isDemo !== true && notificationsRepository.mode === 'supabase');

    if (!canReadNotices) {
      setUnreadNotificationCount(0);
      return () => {
        isActive = false;
      };
    }

    void notificationsRepository.listNotifications()
      .then((items) => {
        if (isActive) setUnreadNotificationCount(items.filter((item) => !item.isRead).length);
      })
      .catch(() => {
        if (isActive) setUnreadNotificationCount(0);
      });

    return () => {
      isActive = false;
    };
  }, [mode, session]));

  const handleSignOut = async () => {
    setSignOutError(null);
    setSigningOut(true);
    try {
      await signOut();
      router.replace('/');
    } catch (error) {
      setSignOutError(mapAuthError(error, 'sign-out').message);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <ProfileOverviewScreen
      hasSession={Boolean(session)}
      isDemoSession={session?.isDemo === true}
      noticesEnabled={(mode === 'demo' && session?.isDemo === true) || ((mode === 'supabase' || mode === 'local-supabase') && session !== null && session.isDemo !== true)}
      onEdit={() => router.push('/profile/edit')}
      onNotifications={() => router.push('/profile/notifications')}
      onSettings={() => router.push('/profile/settings')}
      onSignOut={() => void handleSignOut()}
      repository={profileRepository}
      unreadNotificationCount={unreadNotificationCount}
      signOutError={signOutError}
      signingOut={signingOut}
    />
  );
}
