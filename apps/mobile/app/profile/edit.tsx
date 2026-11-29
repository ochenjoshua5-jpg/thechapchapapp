import { useRouter } from 'expo-router';

import { useAuth } from '@/src/auth';
import { profileRepository } from '@/src/backend/runtime';
import { EditProfileScreen } from '@/src/components/profile/EditProfileScreen';

export default function EditProfileRoute() {
  const router = useRouter();
  const { mode, session } = useAuth();

  return (
    <EditProfileScreen
      hasSession={Boolean(session)}
      mode={mode}
      onBack={() => router.back()}
      repository={profileRepository}
    />
  );
}
