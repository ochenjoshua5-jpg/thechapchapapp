import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';

import { useAuth } from '@/src/auth';
import { chatRepository } from '@/src/backend/runtime';
import { ChatScreen } from '@/src/components/chat/ChatScreen';

export default function ChatsRoute() {
  const router = useRouter();
  const { mode, session } = useAuth();
  const params = useLocalSearchParams<{ conversationId?: string | string[] }>();
  const initialConversationId = typeof params.conversationId === 'string' ? params.conversationId : null;
  const [refreshKey, setRefreshKey] = useState(0);
  const [isFocused, setIsFocused] = useState(false);

  useFocusEffect(useCallback(() => {
    setIsFocused(true);
    setRefreshKey((current) => current + 1);
    return () => setIsFocused(false);
  }, []));

  return (
    <ChatScreen
      currentUserId={session?.userId ?? null}
      initialConversationId={initialConversationId}
      isDemoSession={session?.isDemo === true}
      isFocused={isFocused}
      mode={mode}
      onOpenConnections={() => router.push('/mukwanos')}
      refreshKey={refreshKey}
      repository={chatRepository}
    />
  );
}
