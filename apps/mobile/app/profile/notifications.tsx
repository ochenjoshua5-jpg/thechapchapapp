import { useRouter } from 'expo-router';

import { useAuth } from '@/src/auth';
import { notificationsRepository } from '@/src/backend/runtime';
import { NotificationsScreen } from '@/src/components/notifications/NotificationsScreen';

export default function ProfileNotificationsRoute() {
  const router = useRouter();
  const { mode, session } = useAuth();

  return (
    <NotificationsScreen
      isDemoSession={session?.isDemo === true}
      mode={mode}
      onBack={() => router.back()}
      onOpenNotification={(item) => {
        if (item.targetRoute === 'mukwanos') router.push('/mukwanos');
        else if (item.targetRoute === 'feed') router.push('/(tabs)');
        else if (item.targetRoute === 'safety') router.push('/profile/safety');
      }}
      repository={notificationsRepository}
    />
  );
}
