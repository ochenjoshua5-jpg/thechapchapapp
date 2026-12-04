import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { BackHandler, Platform } from 'react-native';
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
    openConversation: jest.fn(async (_peerUserId: string) => conversationId),
    loadOlderMessages: jest.fn(async (_conversationId: string, _before: { createdAt: string; id: string }) => ({ messages: [], nextCursor: null })),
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
  displayName: 'Ari',
  campusLabel: 'Bweyogerere',
  messages: [],
  olderCursor: null,
};

describe('chat screens', () => {
  it('shows the real-account disabled gate and never calls the chat repository', async () => {
    const repository = makeMockRepository('disabled', emptyThread);
    const { findByTestId, findByText } = await renderSafe(
      <ChatScreen isDemoSession={false} mode="local-supabase" repository={repository} />,
    );

    expect(await findByTestId('chat-disabled-gate')).toBeTruthy();
    expect(await findByText('Messaging unavailable')).toBeTruthy();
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
    expect(await findByText(/start chats with people you haven’t connected with/i)).toBeTruthy();
    expect(queryByText(/new chat|message anyone|find people to message/i)).toBeNull();
    await fireEvent.press(await findByRole('button', { name: 'Open Mukwanos' }));
    expect(onOpenConnections).toHaveBeenCalledTimes(1);
    expect(repository.listConversations).toHaveBeenCalledTimes(1);
  });

  it('handles Android back only for an open, focused conversation and removes the listener', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { configurable: true, value: 'android' });
    const remove = jest.fn();
    let handler: Parameters<typeof BackHandler.addEventListener>[1] | undefined;
    const add = jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, listener) => {
      handler = listener;
      return { remove };
    });
    try {
      const repository = makeMockRepository('demo', emptyThread);
      repository.listConversations.mockResolvedValue([{
        conversationId, peerUserId: emptyThread.peerUserId, displayName: emptyThread.displayName,
        campusLabel: emptyThread.campusLabel, latestMessagePreview: null, updatedAt: '2026-11-29T10:00:00Z', hasUnread: false,
      }]);
      const screen = await renderSafe(<ChatScreen isDemoSession mode="demo" repository={repository} />);
      expect(add).not.toHaveBeenCalled();
      await fireEvent.press(await screen.findByRole('button', { name: 'Conversation with Ari' }));
      expect(await screen.findByTestId('chat-conversation')).toBeTruthy();
      expect(add).toHaveBeenCalledTimes(1);
      await act(() => { expect(handler?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true); });
      expect(screen.queryByTestId('chat-conversation')).toBeNull();
      expect(await screen.findByRole('button', { name: 'Conversation with Ari' })).toBeTruthy();
      expect(remove).toHaveBeenCalledTimes(1);
      await fireEvent.press(screen.getByRole('button', { name: 'Conversation with Ari' }));
      expect(add).toHaveBeenCalledTimes(2);
      await screen.rerender(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 24, left: 0 } }}><ChatScreen isDemoSession isFocused={false} mode="demo" repository={repository} /></SafeAreaProvider>);
      expect(remove).toHaveBeenCalledTimes(2);
      await screen.unmount();
    } finally {
      add.mockRestore();
      Object.defineProperty(Platform, 'OS', { configurable: true, value: originalOS });
    }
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
        currentUserId="viewer-1"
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
        currentUserId="viewer-1"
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

  it('keeps a rate-limited draft and offers a retry instead of dropping the message', async () => {
    const repository = makeMockRepository('supabase', emptyThread);
    repository.sendMessage.mockRejectedValueOnce(new ChatFailure('RATE_LIMITED', 'You are sending messages too quickly.', true));

    const { findByLabelText, findByTestId, findByRole } = await renderSafe(
      <ChatConversationView
        conversationId={conversationId}
        currentUserId="viewer-1"
        onAccessRevoked={jest.fn()}
        onBack={jest.fn()}
        onUpdated={jest.fn()}
        repository={repository}
      />,
    );

    const composer = await findByLabelText('Type a text message');
    await fireEvent.changeText(composer, 'Slow down, not lost');
    await fireEvent.press(await findByRole('button', { name: 'Send message' }));
    expect(await findByTestId('chat-send-failure')).toBeTruthy();
    expect((await findByLabelText('Type a text message')).props.value).toBe('Slow down, not lost');
    expect(await findByRole('button', { name: 'Retry sending message' })).toBeTruthy();
  });

  it('does not render chat in a supabase session that has no repository or session user', async () => {
    const repository = makeMockRepository('disabled', emptyThread);
    const { findByTestId } = await renderSafe(
      <ChatScreen currentUserId={null} isDemoSession={false} mode="supabase" repository={repository} />,
    );

    expect(await findByTestId('chat-disabled-gate')).toBeTruthy();
    expect(repository.listConversations).not.toHaveBeenCalled();
  });
  it('loads earlier messages with the server cursor and shows them above the current thread', async () => {
    const olderCursor = { createdAt: '2026-11-29T09:00:00.000Z', id: '00000000-0000-4000-8000-000000013000' };
    const current = {
      id: '00000000-0000-4000-8000-000000013002',
      conversationId,
      senderUserId: '00000000-0000-4000-8000-000000000005',
      body: 'Current message',
      createdAt: '2026-11-29T10:00:00.000Z',
    };
    const repository = makeMockRepository('demo', { ...emptyThread, messages: [current], olderCursor });
    repository.loadOlderMessages.mockResolvedValueOnce({
      messages: [{
        id: '00000000-0000-4000-8000-000000013001',
        conversationId,
        senderUserId: '00000000-0000-4000-8000-000000000005',
        body: 'Earlier message',
        createdAt: '2026-11-29T08:00:00.000Z',
      }],
      nextCursor: null,
    });

    const { findByText, getByRole, queryByRole } = await renderSafe(
      <ChatConversationView
        conversationId={conversationId}
        currentUserId="viewer-1"
        onAccessRevoked={jest.fn()}
        onBack={jest.fn()}
        onUpdated={jest.fn()}
        repository={repository}
      />,
    );

    expect(await findByText('Current message')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Load earlier messages' }));

    expect(repository.loadOlderMessages).toHaveBeenCalledWith(conversationId, olderCursor);
    expect(await findByText('Earlier message')).toBeTruthy();
    expect(queryByRole('button', { name: 'Load earlier messages' })).toBeNull();
  });

});
