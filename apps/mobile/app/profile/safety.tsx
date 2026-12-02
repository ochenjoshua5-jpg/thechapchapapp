import { useRouter } from 'expo-router';

import { useAuth } from '@/src/auth';
import { SafetyCentre } from '@/src/components/safety/SafetyCentre';

export default function SafetyCentreRoute() {
  const router = useRouter();
  const { mode } = useAuth();

  return <SafetyCentre mode={mode} onBack={() => router.back()} onModeration={() => router.push('/profile/moderation')} />;
}
