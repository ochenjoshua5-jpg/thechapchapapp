import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';

import { useAuth } from '@/src/auth';
import { chatRepository } from '@/src/backend/runtime';
import { ChatScreen } from '@/src/components/chat/ChatScreen';

export default function ChatsRoute() {
  const router = useRouter();
  const { mode, session } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [isFocused, setIsFocused] = useState(false);

  useFocusEffect(useCallback(() => {
    setIsFocused(true);
    setRefreshKey((current) => current + 1);
    return () => setIsFocused(false);
  }, []));

  return (
    <ChatScreen
      isDemoSession={session?.isDemo === true}
      isFocused={isFocused}
      mode={mode}
      onOpenConnections={() => router.push('/mukwanos')}
      refreshKey={refreshKey}
      repository={chatRepository}
    />
  );
}
