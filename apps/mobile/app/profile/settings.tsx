import { useRouter } from 'expo-router';

import { useAuth } from '@/src/auth';
import { profileRepository } from '@/src/backend/runtime';
import { SettingsScreen } from '@/src/components/profile/SettingsScreen';

export default function ProfileSettingsRoute() {
  const router = useRouter();
  const { mode, session } = useAuth();

  return (
    <SettingsScreen
      hasSession={Boolean(session)}
      mode={mode}
      onBack={() => router.back()}
      onDeleteAccount={() => router.push('/profile/delete-account')}
      onEditProfile={() => router.push('/profile/edit')}
      onNotifications={() => router.push('/profile/notifications')}
      onSafetyCentre={() => router.push('/profile/safety')}
      repository={profileRepository}
    />
  );
}
