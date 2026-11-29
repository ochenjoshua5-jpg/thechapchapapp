import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ChatFailure } from '@/src/chat/errors';
import type { ChatRepository, ChatSendResult, ChatThread } from '@/src/chat/types';
import { ChatConversationView } from '@/src/components/chat/ChatConversationView';
import { ChatScreen } from '@/src/components/chat/ChatScreen';

const conversationId = '00000000-0000-4000-8000-000000013001';

async function renderSafe(children: React.ReactElement) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      {children}
    </SafeAreaProvider>,
  );
}

function makeMockRepository(mode: ChatRepository['mode'], thread: ChatThread): jest.Mocked<ChatRepository> {
  return {
    mode,
    listConversations: jest.fn(async () => []),
    getConversation: jest.fn(async (_conversationId: string) => thread),
    markRead: jest.fn(async (_conversationId: string) => undefined),
    sendMessage: jest.fn(async (_input: Parameters<ChatRepository['sendMessage']>[0]) => ({
      message: {
        id: '00000000-0000-4000-8000-000000013101',
        conversationId,
        senderUserId: '00000000-0000-4000-8000-000000000004',
        body: 'A synthetic message',
        createdAt: '2026-11-29T10:00:00.000Z',
      },
      idempotent: false,
    })),
  };
}

const emptyThread: ChatThread = {
  conversationId,
  peerUserId: '00000000-0000-4000-8000-000000000005',
  displayName: 'Ari Example',
  campusLabel: 'Bweyogerere',
  messages: [],
};

describe('chat screens', () => {
  it('shows the real-account disabled gate and never calls the chat repository', async () => {
    const repository = makeMockRepository('disabled', emptyThread);
    const { findByTestId, findByText } = await renderSafe(
      <ChatScreen isDemoSession={false} mode="local-supabase" repository={repository} />,
    );

    expect(await findByTestId('chat-disabled-gate')).toBeTruthy();
    expect(await findByText('Chat is off')).toBeTruthy();
    expect(repository.listConversations).not.toHaveBeenCalled();
    expect(repository.getConversation).not.toHaveBeenCalled();
    expect(repository.sendMessage).not.toHaveBeenCalled();
  });

  it('also keeps a demo-mode route closed without the exact synthetic demo session', async () => {
    const repository = makeMockRepository('demo', emptyThread);
    const { findByTestId } = await renderSafe(
      <ChatScreen isDemoSession={false} mode="demo" repository={repository} />,
    );

    expect(await findByTestId('chat-disabled-gate')).toBeTruthy();
    expect(repository.listConversations).not.toHaveBeenCalled();
  });

  it('shows a true accepted-connection empty state without a stranger or new-chat action', async () => {
    const repository = makeMockRepository('demo', emptyThread);
    const onOpenConnections = jest.fn();
    const { findByRole, findByText, queryByText } = await renderSafe(
      <ChatScreen isDemoSession mode="demo" onOpenConnections={onOpenConnections} repository={repository} />,
    );

    expect(await findByRole('header', { name: 'No accepted conversations yet' })).toBeTruthy();
    expect(await findByText(/no search-for-strangers or start-new-chat action/i)).toBeTruthy();
    expect(queryByText(/new chat|message anyone|find people to message/i)).toBeNull();
    await fireEvent.press(await findByRole('button', { name: 'Open Mukwanos' }));
    expect(onOpenConnections).toHaveBeenCalledTimes(1);
    expect(repository.listConversations).toHaveBeenCalledTimes(1);
  });

  it('shows a sending message and disables the composer until the save resolves', async () => {
    const repository = makeMockRepository('demo', emptyThread);
    let finishSend: (result: ChatSendResult) => void = () => undefined;
    repository.sendMessage.mockReturnValueOnce(new Promise<ChatSendResult>((resolve) => {
      finishSend = resolve;
    }));

    const { findByText, getByLabelText, getByRole, queryByText } = await renderSafe(
      <ChatConversationView
        conversationId={conversationId}
        onAccessRevoked={jest.fn()}
        onBack={jest.fn()}
        onUpdated={jest.fn()}
        repository={repository}
      />,
    );

    expect(await findByText('No messages yet')).toBeTruthy();
    await fireEvent.changeText(getByLabelText('Type a text message'), 'Saving one safe message');
    await fireEvent.press(getByRole('button', { name: 'Send message' }));

    expect(await findByText('Sending…')).toBeTruthy();
    expect(getByLabelText('Type a text message').props.editable).toBe(false);
    expect(getByRole('button', { name: 'Sending message' }).props.accessibilityState).toMatchObject({
      disabled: true,
      busy: true,
    });

    finishSend({
      message: {
        id: '00000000-0000-4000-8000-000000013103',
        conversationId,
        senderUserId: '00000000-0000-4000-8000-000000000004',
        body: 'Saving one safe message',
        createdAt: '2026-11-29T10:05:00.000Z',
      },
      idempotent: false,
    });
    await waitFor(() => expect(queryByText('Sending…')).toBeNull());
  });

  it('preserves a failed draft and retries with the same idempotency key', async () => {
    const repository = makeMockRepository('demo', emptyThread);
    repository.sendMessage
      .mockRejectedValueOnce(new ChatFailure('UNAVAILABLE', 'A temporary local storage failure.', true))
      .mockResolvedValueOnce({
        message: {
          id: '00000000-0000-4000-8000-000000013102',
          conversationId,
          senderUserId: '00000000-0000-4000-8000-000000000004',
          body: 'A safe retry',
          createdAt: '2026-11-29T10:03:00.000Z',
        },
        idempotent: true,
      });

    const { findByText, findByTestId, getByLabelText, getByRole, queryByTestId } = await renderSafe(
      <ChatConversationView
        conversationId={conversationId}
        onAccessRevoked={jest.fn()}
        onBack={jest.fn()}
        onUpdated={jest.fn()}
        repository={repository}
      />,
    );

    expect(await findByText('No messages yet')).toBeTruthy();
    await fireEvent.changeText(getByLabelText('Type a text message'), 'A safe retry');
    await fireEvent.press(getByRole('button', { name: 'Send message' }));
    expect(await findByTestId('chat-send-failure')).toBeTruthy();
    expect(getByLabelText('Type a text message').props.value).toBe('A safe retry');

    await fireEvent.press(getByRole('button', { name: 'Retry sending message' }));
    await waitFor(() => expect(repository.sendMessage).toHaveBeenCalledTimes(2));
    const firstAttempt = repository.sendMessage.mock.calls[0]?.[0];
    const retryAttempt = repository.sendMessage.mock.calls[1]?.[0];
    expect(firstAttempt).toMatchObject({ conversationId, body: 'A safe retry' });
    expect(retryAttempt).toEqual(firstAttempt);
    await waitFor(() => expect(queryByTestId('chat-send-failure')).toBeNull());
    expect(getByLabelText('Type a text message').props.value).toBe('');
  });
});
