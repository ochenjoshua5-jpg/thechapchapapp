import { useRouter } from 'expo-router';

import { useAuth } from '@/src/auth';
import { profileRepository } from '@/src/backend/runtime';
import { DeleteAccountScreen } from '@/src/components/profile/DeleteAccountScreen';

export default function DeleteAccountRoute() {
  const router = useRouter();
  const { mode, signOut } = useAuth();

  const finishDeletion = async () => {
    await signOut().catch(() => undefined);
    router.replace('/');
  };

  return (
    <DeleteAccountScreen
      mode={mode}
      onBack={() => router.back()}
      onDeleted={finishDeletion}
      repository={profileRepository}
    />
  );
}
