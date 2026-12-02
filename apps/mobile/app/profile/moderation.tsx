import { useRouter } from 'expo-router';
import { useAuth } from '@/src/auth';
import { moderationRepository } from '@/src/backend/runtime';
import { ModerationQueue } from '@/src/components/safety/ModerationQueue';

export default function ModerationRoute() {
  const router = useRouter();
  const { mode } = useAuth();
  return <ModerationQueue mode={mode} onBack={() => router.back()} repository={moderationRepository} />;
}
