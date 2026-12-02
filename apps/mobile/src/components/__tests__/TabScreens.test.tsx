import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DisabledChatRepository } from '@/src/chat/disabledRepository';
import { ChatScreen } from '@/src/components/chat/ChatScreen';

describe('Chats tab screen', () => {
  it('uses the shared shell and keeps real-account chat disabled', async () => {
    const { getByRole, getByTestId, getByText } = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 360, height: 800 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <ChatScreen isDemoSession={false} mode="local-supabase" repository={new DisabledChatRepository()} />
      </SafeAreaProvider>,
    );

    expect(getByRole('header', { name: 'Chats' })).toBeTruthy();
    expect(getByTestId('chat-disabled-gate')).toBeTruthy();
    expect(getByText('Messaging unavailable')).toBeTruthy();
  });
});
