import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/src/auth';
import { mapAuthError } from '@/src/auth/errors';
import { profileRepository } from '@/src/backend/runtime';
import { ProfileOverviewScreen } from '@/src/components/profile/ProfileOverviewScreen';

export default function MySpaceRoute() {
  const router = useRouter();
  const { mode, session, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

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
      mode={mode}
      onEdit={() => router.push('/profile/edit')}
      onSettings={() => router.push('/profile/settings')}
      onSignOut={() => void handleSignOut()}
      repository={profileRepository}
      signOutError={signOutError}
      signingOut={signingOut}
    />
  );
}
