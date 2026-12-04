import type { SupabaseClient } from '@supabase/supabase-js';

import { ChatFailure } from '@/src/chat/errors';
import { LocalSupabaseChatRepository } from '@/src/chat/localSupabaseRepository';

const conversationId = '00000000-0000-4000-8000-000000013001';
const peerUserId = '00000000-0000-4000-8000-000000000005';
const senderUserId = '00000000-0000-4000-8000-000000000004';
const messageId = '00000000-0000-4000-8000-000000013101';
const olderId = '00000000-0000-4000-8000-000000013000';
const idempotencyKey = '00000000-0000-4000-8000-000000013201';
const at = '2026-11-29T10:00:00.000Z';

type RpcResult = { data: unknown; error: unknown };

function makeClient(responses: Record<string, RpcResult | RpcResult[]>) {
  const queues = Object.fromEntries(Object.entries(responses).map(([name, value]) => [name, Array.isArray(value) ? [...value] : [value]]));
  const rpc = jest.fn(async (name: string) => {
    const queue = queues[name];
    if (!queue || queue.length === 0) throw new Error(`unexpected rpc ${name}`);
    return queue.length > 1 ? queue.shift() : queue[0];
  });
  const removeChannel = jest.fn(async () => 'ok');
  const channelObject: { on: jest.Mock; subscribe: jest.Mock } = {
    on: jest.fn(),
    subscribe: jest.fn(),
  };
  channelObject.on.mockReturnValue(channelObject);
  channelObject.subscribe.mockReturnValue(channelObject);
  const channel = jest.fn(() => channelObject);
  return {
    client: { rpc, channel, removeChannel } as unknown as SupabaseClient,
    rpc,
    channel,
    channelObject,
    removeChannel,
  };
}

const message = (overrides: Record<string, unknown> = {}) => ({
  id: messageId,
  conversationId,
  senderUserId,
  body: 'Hello',
  createdAt: at,
  ...overrides,
});

const summary = {
  conversationId,
  peerUserId,
  displayName: 'Ari',
  campusLabel: 'Bweyogerere',
  latestMessagePreview: 'Hello',
  updatedAt: at,
  hasUnread: true,
};

describe('local Supabase chat repository', () => {
  it('lists conversations through the list RPC and keeps only allow-listed fields', async () => {
    const { client, rpc } = makeClient({
      chat_list_conversations: { data: [{ ...summary, privateNote: 'must not leak' }], error: null },
    });
    const repository = new LocalSupabaseChatRepository(client);

    const list = await repository.listConversations();

    expect(rpc).toHaveBeenCalledWith('chat_list_conversations');
    expect(list).toEqual([summary]);
    expect(JSON.stringify(list)).not.toContain('privateNote');
  });

  it('loads a thread with oldest-first messages and a history cursor, using the server list for identity', async () => {
    const { client, rpc } = makeClient({
      chat_get_messages: {
        data: {
          items: [message({ id: messageId, createdAt: at }), message({ id: olderId, createdAt: '2026-11-29T09:00:00.000Z' })],
          hasMore: true,
          nextCursor: { createdAt: '2026-11-29T09:00:00.000Z', id: olderId },
        },
        error: null,
      },
      chat_list_conversations: { data: [summary], error: null },
    });
    const repository = new LocalSupabaseChatRepository(client);

    const thread = await repository.getConversation(conversationId);

    expect(rpc).toHaveBeenCalledWith('chat_get_messages', { p_conversation_id: conversationId, p_limit: 30 });
    expect(thread.messages.map((item) => item.id)).toEqual([olderId, messageId]);
    expect(thread.olderCursor).toEqual({ createdAt: '2026-11-29T09:00:00.000Z', id: olderId });
    expect(thread.displayName).toBe('Ari');
  });

  it('sends with the caller idempotency key and returns the idempotent flag', async () => {
    const { client, rpc } = makeClient({
      chat_send_message: { data: { idempotent: true, message: message() }, error: null },
    });
    const repository = new LocalSupabaseChatRepository(client);

    const result = await repository.sendMessage({ conversationId, body: 'Hello', idempotencyKey });

    expect(rpc).toHaveBeenCalledWith('chat_send_message', {
      p_conversation_id: conversationId,
      p_body: 'Hello',
      p_idempotency_key: idempotencyKey,
    });
    expect(result).toEqual({ idempotent: true, message: message() });
  });

  it('maps a rate limit to a retryable RATE_LIMITED failure and an access denial to FORBIDDEN', async () => {
    const limited = new LocalSupabaseChatRepository(makeClient({
      chat_send_message: { data: null, error: { code: '53400', message: 'too quickly' } },
    }).client);
    await expect(limited.sendMessage({ conversationId, body: 'x', idempotencyKey })).rejects.toMatchObject({
      code: 'RATE_LIMITED',
      retryable: true,
    });

    const denied = new LocalSupabaseChatRepository(makeClient({
      chat_get_messages: { data: null, error: { code: '42501', message: 'Conversation not available.' } },
    }).client);
    const failure = await denied.getConversation(conversationId).catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(ChatFailure);
    expect(failure).toMatchObject({ code: 'FORBIDDEN', retryable: false });
  });

  it('maps a sign-in requirement to NOT_AUTHENTICATED and an unknown error to a retryable UNAVAILABLE', async () => {
    const signedOut = new LocalSupabaseChatRepository(makeClient({
      chat_list_conversations: { data: null, error: { code: '42501', message: 'Authentication required.' } },
    }).client);
    await expect(signedOut.listConversations()).rejects.toMatchObject({ code: 'NOT_AUTHENTICATED' });

    const down = new LocalSupabaseChatRepository(makeClient({
      chat_list_conversations: { data: null, error: { code: 'PGRST000', message: 'network' } },
    }).client);
    await expect(down.listConversations()).rejects.toMatchObject({ code: 'UNAVAILABLE', retryable: true });
  });

  it('rejects malformed identifiers and keys before any network call', async () => {
    const { client, rpc } = makeClient({});
    const repository = new LocalSupabaseChatRepository(client);

    await expect(repository.getConversation('not-a-uuid')).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.sendMessage({ conversationId, body: 'x', idempotencyKey: 'short' })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.openConversation('nope')).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('treats a malformed server payload as INVALID_DATA rather than rendering it', async () => {
    const repository = new LocalSupabaseChatRepository(makeClient({
      chat_list_conversations: { data: [{ ...summary, conversationId: 'bad' }], error: null },
    }).client);

    await expect(repository.listConversations()).rejects.toMatchObject({ code: 'INVALID_DATA' });
  });

  it('opens a conversation through the open RPC and returns its id', async () => {
    const { client, rpc } = makeClient({ chat_open_conversation: { data: conversationId, error: null } });
    const repository = new LocalSupabaseChatRepository(client);

    await expect(repository.openConversation(peerUserId)).resolves.toBe(conversationId);
    expect(rpc).toHaveBeenCalledWith('chat_open_conversation', { p_peer_user_id: peerUserId });
  });

  it('subscribes to the private conversation channel and cleans up on unsubscribe', () => {
    jest.useFakeTimers();
    const { client, channel, channelObject, removeChannel } = makeClient({});
    const repository = new LocalSupabaseChatRepository(client);
    const onChange = jest.fn();

    const stop = repository.subscribe(conversationId, onChange);
    expect(channel).toHaveBeenCalledWith(`chat:${conversationId}`, { config: { private: true } });
    expect(channelObject.on).toHaveBeenCalledWith('broadcast', { event: 'message' }, expect.any(Function));

    jest.advanceTimersByTime(15_000);
    expect(onChange).toHaveBeenCalledTimes(1);

    stop();
    expect(removeChannel).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(30_000);
    expect(onChange).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
