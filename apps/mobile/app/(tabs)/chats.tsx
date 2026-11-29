import { useRouter } from 'expo-router';

import { ComingSoonScreen } from '@/src/components/ComingSoonScreen';

export default function ChatsRoute() {
  const router = useRouter();
  return <ComingSoonScreen onSafetyCentre={() => router.push('/profile/safety')} title="Chats" />;
}
