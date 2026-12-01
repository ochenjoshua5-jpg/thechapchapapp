import { DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import { DemoConnectionsRepository } from '@/src/connections/demoRepository';
import { DemoSafetyRepository } from '@/src/safety/demoRepository';
import { DEMO_CHAT_FIXTURES } from '@/src/chat/demoData';
import { ChatFailure } from '@/src/chat/errors';
import { DemoChatRepository, DEMO_CHAT_STORAGE_KEY } from '@/src/chat/demoRepository';

const ARI_CONVERSATION_ID = DEMO_CHAT_FIXTURES[0]!.conversationId;
const KITO_CONVERSATION_ID = DEMO_CHAT_FIXTURES[1]!.conversationId;
const UNKNOWN_CONVERSATION_ID = '00000000-0000-4000-8000-000099999999';
const IDEMPOTENCY_KEY = '10000000-0000-4000-8000-000000000001';

class MemoryStorage implements KeyValueStorage {
  readonly values = new Map<string, string>();

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  async removeItem(key: string) {
    this.values.delete(key);
  }
}

class CommitThenFailStorage extends MemoryStorage {
  private shouldFailChatWrite = true;

  override async setItem(key: string, value: string) {
    this.values.set(key, value);
    if (key === DEMO_CHAT_STORAGE_KEY && this.shouldFailChatWrite) {
      this.shouldFailChatWrite = false;
      throw new Error('simulated write acknowledgement loss');
    }
  }
}

async function createAcceptedAriFixture(storage: MemoryStorage) {
  await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
  const connections = new DemoConnectionsRepository(storage);
  const snapshot = await connections.getConnections();
  const ariRequest = snapshot.incoming.find((entry) => entry.displayName === 'Ari Example');
  if (!ariRequest) throw new Error('Expected the seeded Ari connection request');
  await connections.acceptRequest({ requestId: ariRequest.requestId, idempotencyKey: IDEMPOTENCY_KEY });
  return { connections, repository: new DemoChatRepository(storage, connections) };
}

function expectFailureCode(promise: Promise<unknown>, code: ChatFailure['code']) {
  return expect(promise).rejects.toMatchObject({ name: 'ChatFailure', code });
}

describe('demo chat repository', () => {
  it('requires the exact synthetic session and only lists accepted, current demo connections', async () => {
    const storage = new MemoryStorage();
    const connections = new DemoConnectionsRepository(storage);
    const repository = new DemoChatRepository(storage, connections);

    await expectFailureCode(repository.listConversations(), 'NOT_AUTHENTICATED');
    await storage.setItem(DEMO_SESSION_KEY, '00000000-0000-4000-8000-000000000099');
    await expectFailureCode(repository.listConversations(), 'NOT_AUTHENTICATED');

    await storage.setItem(DEMO_SESSION_KEY, DEMO_USER_ID);
    expect(await repository.listConversations()).toEqual([]);

    const snapshot = await connections.getConnections();
    const ariRequest = snapshot.incoming.find((entry) => entry.displayName === 'Ari Example');
    expect(ariRequest).toBeDefined();
    await connections.acceptRequest({ requestId: ariRequest!.requestId, idempotencyKey: IDEMPOTENCY_KEY });

    const conversations = await repository.listConversations();
    expect(conversations.map((item) => item.peerUserId)).toEqual([DEMO_CHAT_FIXTURES[0]!.peerUserId]);
    expect(conversations.map((item) => item.conversationId)).toEqual([ARI_CONVERSATION_ID]);
    expect(conversations.some((item) => item.conversationId === KITO_CONVERSATION_ID)).toBe(false);
  });

  it('denies unknown and not-accepted conversations, then denies the accepted peer after a block', async () => {
    const storage = new MemoryStorage();
    const { repository } = await createAcceptedAriFixture(storage);
    const messageInput = {
      conversationId: ARI_CONVERSATION_ID,
      body: 'A safe synthetic message',
      idempotencyKey: '10000000-0000-4000-8000-000000000002',
    };

    await expectFailureCode(repository.getConversation(UNKNOWN_CONVERSATION_ID), 'FORBIDDEN');
    await expectFailureCode(repository.getConversation(KITO_CONVERSATION_ID), 'FORBIDDEN');
    await expectFailureCode(repository.sendMessage({ ...messageInput, conversationId: KITO_CONVERSATION_ID }), 'FORBIDDEN');

    const safety = new DemoSafetyRepository(storage);
    const ariUserId = DEMO_CHAT_FIXTURES[0]!.peerUserId;
    await safety.blockTarget({ type: 'profile', id: ariUserId, label: 'Ari Example' });

    expect(await repository.listConversations()).toEqual([]);
    await expectFailureCode(repository.getConversation(ARI_CONVERSATION_ID), 'FORBIDDEN');
    await expectFailureCode(repository.sendMessage(messageInput), 'FORBIDDEN');
  });

  it('rechecks an open synthetic thread after a block without logging message content', async () => {
    const storage = new MemoryStorage();
    const { repository } = await createAcceptedAriFixture(storage);
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const body = 'Synthetic private message sentinel';
    try {
      await repository.getConversation(ARI_CONVERSATION_ID);
      await new DemoSafetyRepository(storage).blockTarget({
        type: 'profile', id: DEMO_CHAT_FIXTURES[0]!.peerUserId, label: 'Ari Example',
      });
      await expectFailureCode(repository.getConversation(ARI_CONVERSATION_ID), 'FORBIDDEN');
      await expectFailureCode(repository.markRead(ARI_CONVERSATION_ID), 'FORBIDDEN');
      await expectFailureCode(repository.sendMessage({
        conversationId: ARI_CONVERSATION_ID,
        body,
        idempotencyKey: '10000000-0000-4000-8000-000000000006',
      }), 'FORBIDDEN');
      for (const spy of [log, warn, error]) {
        expect(JSON.stringify(spy.mock.calls)).not.toContain(body);
      }
    } finally {
      log.mockRestore();
      warn.mockRestore();
      error.mockRestore();
    }
  });

  it('uses the same idempotency key to replay one persisted message after a lost write acknowledgement', async () => {
    const storage = new CommitThenFailStorage();
    const { repository } = await createAcceptedAriFixture(storage);
    const input = {
      conversationId: ARI_CONVERSATION_ID,
      body: 'One message, safely retried',
      idempotencyKey: '10000000-0000-4000-8000-000000000003',
    };

    await expectFailureCode(repository.sendMessage(input), 'UNAVAILABLE');
    const retry = await repository.sendMessage(input);
    const thread = await repository.getConversation(ARI_CONVERSATION_ID);
    const matchingMessages = thread.messages.filter((message) => message.body === input.body);

    expect(retry.idempotent).toBe(true);
    expect(retry.message.body).toBe(input.body);
    expect(matchingMessages).toHaveLength(1);
    expect(matchingMessages[0]?.id).toBe(retry.message.id);
  });

  it('replays duplicate calls without creating a second message and rejects key reuse for different content', async () => {
    const storage = new MemoryStorage();
    const { repository } = await createAcceptedAriFixture(storage);
    const input = {
      conversationId: ARI_CONVERSATION_ID,
      body: 'Meet at the study circle',
      idempotencyKey: '10000000-0000-4000-8000-000000000004',
    };

    const first = await repository.sendMessage(input);
    const replay = await repository.sendMessage(input);
    const thread = await repository.getConversation(ARI_CONVERSATION_ID);

    expect(first.idempotent).toBe(false);
    expect(replay).toMatchObject({ idempotent: true, message: { id: first.message.id } });
    expect(thread.messages.filter((message) => message.id === first.message.id)).toHaveLength(1);
    await expectFailureCode(repository.sendMessage({ ...input, body: 'Different text' }), 'CONFLICT');
  });

  it('validates plain-text message length and permits mark-read only for current members', async () => {
    const storage = new MemoryStorage();
    const { repository } = await createAcceptedAriFixture(storage);

    await expectFailureCode(repository.sendMessage({
      conversationId: ARI_CONVERSATION_ID,
      body: 'x'.repeat(501),
      idempotencyKey: '10000000-0000-4000-8000-000000000005',
    }), 'INVALID_INPUT');
    await expectFailureCode(repository.markRead(KITO_CONVERSATION_ID), 'FORBIDDEN');
    await expect(repository.markRead(ARI_CONVERSATION_ID)).resolves.toBeUndefined();
    await expect(repository.getConversation(ARI_CONVERSATION_ID)).resolves.toMatchObject({ conversationId: ARI_CONVERSATION_ID });
  });

  it('rejects non-member senders and message/ledger fields outside their safe allow-lists', async () => {
    const storedMessage = {
      id: '00000000-0000-4000-8000-000000130400',
      conversationId: ARI_CONVERSATION_ID,
      senderUserId: DEMO_USER_ID,
      body: 'A local message',
      createdAt: '2026-11-29T10:00:00.000Z',
    };
    const invalidStates = [
      {
        version: 1,
        nextMessageNumber: 130401,
        messages: [{ ...storedMessage, senderUserId: '00000000-0000-4000-8000-000000000099' }],
        ledger: [],
        readConversationIds: [],
      },
      {
        version: 1,
        nextMessageNumber: 130401,
        messages: [{ ...storedMessage, privateDetails: 'must not escape' }],
        ledger: [],
        readConversationIds: [],
      },
      {
        version: 1,
        nextMessageNumber: 130401,
        messages: [storedMessage],
        ledger: [{ idempotencyKey: IDEMPOTENCY_KEY, messageId: storedMessage.id, reportId: 'not-allowed' }],
        readConversationIds: [],
      },
    ];

    for (const state of invalidStates) {
      const storage = new MemoryStorage();
      const { repository } = await createAcceptedAriFixture(storage);
      await storage.setItem(DEMO_CHAT_STORAGE_KEY, JSON.stringify(state));
      await expectFailureCode(repository.getConversation(ARI_CONVERSATION_ID), 'INVALID_DATA');
    }
  });

  it('serializes concurrent retries so one key still creates exactly one message', async () => {
    const storage = new MemoryStorage();
    const { repository } = await createAcceptedAriFixture(storage);
    const input = {
      conversationId: ARI_CONVERSATION_ID,
      body: 'Concurrent safe retry',
      idempotencyKey: '10000000-0000-4000-8000-000000000006',
    };

    const results = await Promise.all([repository.sendMessage(input), repository.sendMessage(input)]);
    const thread = await repository.getConversation(ARI_CONVERSATION_ID);

    expect(results.map((result) => result.idempotent)).toEqual([false, true]);
    expect(new Set(results.map((result) => result.message.id)).size).toBe(1);
    expect(thread.messages.filter((message) => message.body === input.body)).toHaveLength(1);
  });
});
