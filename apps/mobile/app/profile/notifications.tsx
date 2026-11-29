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
      repository={notificationsRepository}
    />
  );
}
