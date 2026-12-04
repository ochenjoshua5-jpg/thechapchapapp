import { DEMO_SESSION_KEY, DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import type { KeyValueStorage } from '@/src/auth/storage';
import type { CommunityConnectionsRepository, CommunityConnectionSnapshot } from '@/src/connections/types';
import { getDemoBlockedUserIds } from '@/src/safety/demoRepository';
import { isIdempotencyKey } from '@/src/ugc/idempotency';
import { DEMO_CHAT_FIRST_MESSAGE_NUMBER, DEMO_CHAT_FIXTURES, DEMO_CHAT_MAX_MESSAGE_LENGTH, DEMO_CHAT_MAX_MESSAGES_PER_CONVERSATION } from '@/src/chat/demoData';
import { ChatFailure, unavailableChatFailure } from '@/src/chat/errors';
import type { ChatConversationSummary, ChatMessage, ChatRepository, ChatSendResult, ChatThread } from '@/src/chat/types';

export const DEMO_CHAT_STORAGE_KEY = 'chapchap.chat.demo.v1';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_STORED_MESSAGES = DEMO_CHAT_MAX_MESSAGES_PER_CONVERSATION * DEMO_CHAT_FIXTURES.length;

const fixtureById = new Map(DEMO_CHAT_FIXTURES.map((fixture) => [fixture.conversationId, fixture]));
const seededMessageIds = new Set(DEMO_CHAT_FIXTURES.flatMap((fixture) => fixture.messages.map((message) => message.id)));

type StoredLedgerEntry = {
  idempotencyKey: string;
  messageId: string;
};

type DemoChatState = {
  version: 1;
  nextMessageNumber: number;
  messages: ChatMessage[];
  ledger: StoredLedgerEntry[];
  readConversationIds: string[];
};

const storageQueues = new WeakMap<KeyValueStorage, Promise<void>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSafeMessageBody(value: unknown): value is string {
  return typeof value === 'string'
    && value.trim() === value
    && value.length > 0
    && Array.from(value).length <= DEMO_CHAT_MAX_MESSAGE_LENGTH
    && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value);
}

function validateMessageBody(value: unknown): string {
  if (!isSafeMessageBody(value)) {
    throw new ChatFailure('INVALID_INPUT', `Messages must be 1–${DEMO_CHAT_MAX_MESSAGE_LENGTH} characters of plain text.`);
  }
  return value.trim();
}

function isValidMessage(value: unknown): value is ChatMessage {
  if (!isRecord(value)
    || Object.keys(value).some((key) => !['id', 'conversationId', 'senderUserId', 'body', 'createdAt'].includes(key))
    || typeof value.id !== 'string'
    || !UUID_PATTERN.test(value.id)
    || typeof value.conversationId !== 'string'
    || !fixtureById.has(value.conversationId)
    || typeof value.senderUserId !== 'string'
    || typeof value.body !== 'string'
    || !isSafeMessageBody(value.body)
    || typeof value.createdAt !== 'string'
    || !Number.isFinite(Date.parse(value.createdAt))) {
    return false;
  }
  const fixture = fixtureById.get(value.conversationId);
  return Boolean(fixture?.memberUserIds.includes(value.senderUserId));
}

function emptyState(): DemoChatState {
  return {
    version: 1,
    nextMessageNumber: DEMO_CHAT_FIRST_MESSAGE_NUMBER,
    messages: [],
    ledger: [],
    readConversationIds: [],
  };
}

function parseState(value: unknown): DemoChatState | null {
  if (!isRecord(value)
    || Object.keys(value).some((key) => !['version', 'nextMessageNumber', 'messages', 'ledger', 'readConversationIds'].includes(key))
    || value.version !== 1
    || !Number.isSafeInteger(value.nextMessageNumber)
    || (value.nextMessageNumber as number) < DEMO_CHAT_FIRST_MESSAGE_NUMBER
    || (value.nextMessageNumber as number) > 999_999_999_999
    || !Array.isArray(value.messages)
    || value.messages.length > MAX_STORED_MESSAGES
    || !value.messages.every(isValidMessage)
    || !Array.isArray(value.ledger)
    || value.ledger.length > MAX_STORED_MESSAGES
    || !value.ledger.every((entry) => isRecord(entry)
      && Object.keys(entry).every((key) => key === 'idempotencyKey' || key === 'messageId')
      && typeof entry.idempotencyKey === 'string'
      && isIdempotencyKey(entry.idempotencyKey)
      && typeof entry.messageId === 'string'
      && UUID_PATTERN.test(entry.messageId))
    || !Array.isArray(value.readConversationIds)
    || !value.readConversationIds.every((id) => typeof id === 'string' && fixtureById.has(id))) {
    return null;
  }

  const messages = value.messages as ChatMessage[];
  const ledger = value.ledger as StoredLedgerEntry[];
  const readConversationIds = value.readConversationIds as string[];
  const nextMessageNumber = value.nextMessageNumber as number;
  if (new Set(messages.map((message) => message.id)).size !== messages.length
    || messages.some((message) => {
      const sequence = Number(message.id.slice(-12));
      return seededMessageIds.has(message.id)
        || !Number.isSafeInteger(sequence)
        || sequence < DEMO_CHAT_FIRST_MESSAGE_NUMBER
        || sequence >= nextMessageNumber;
    })
    || new Set(ledger.map((entry) => entry.idempotencyKey)).size !== ledger.length
    || new Set(ledger.map((entry) => entry.messageId)).size !== ledger.length
    || ledger.some((entry) => !messages.some((message) => message.id === entry.messageId))
    || new Set(readConversationIds).size !== readConversationIds.length) {
    return null;
  }

  const perConversationCounts = new Map<string, number>();
  messages.forEach((message) => perConversationCounts.set(
    message.conversationId,
    (perConversationCounts.get(message.conversationId) ?? 0) + 1,
  ));
  if ([...perConversationCounts.values()].some((count) => count > DEMO_CHAT_MAX_MESSAGES_PER_CONVERSATION)) {
    return null;
  }

  return {
    version: 1,
    nextMessageNumber: value.nextMessageNumber as number,
    messages,
    ledger,
    readConversationIds,
  };
}

function nextMessageId(sequence: number): string {
  return `00000000-0000-4000-8000-${sequence.toString().padStart(12, '0')}`;
}

function compareMessages(left: ChatMessage, right: ChatMessage): number {
  return Date.parse(left.createdAt) - Date.parse(right.createdAt) || left.id.localeCompare(right.id);
}

function copyMessage(message: ChatMessage): ChatMessage {
  return { ...message };
}

function threadMessages(fixtureId: string, fixtureMessages: readonly ChatMessage[], state: DemoChatState): ChatMessage[] {
  return [...fixtureMessages, ...state.messages.filter((message) => message.conversationId === fixtureId)]
    .sort(compareMessages)
    .map(copyMessage);
}

async function readState(storage: KeyValueStorage): Promise<DemoChatState> {
  let raw: string | null;
  try {
    raw = await storage.getItem(DEMO_CHAT_STORAGE_KEY);
  } catch {
    throw unavailableChatFailure();
  }
  if (raw === null) return emptyState();

  try {
    const parsed = parseState(JSON.parse(raw) as unknown);
    if (!parsed) {
      throw new ChatFailure('INVALID_DATA', 'This conversation could not be opened safely. No messages were changed.');
    }
    return parsed;
  } catch (error) {
    if (error instanceof ChatFailure) throw error;
    throw new ChatFailure('INVALID_DATA', 'This conversation could not be opened safely. No messages were changed.');
  }
}

async function persistState(storage: KeyValueStorage, state: DemoChatState): Promise<void> {
  try {
    await storage.setItem(DEMO_CHAT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    throw unavailableChatFailure();
  }
}

async function requireDemoActor(storage: KeyValueStorage): Promise<string> {
  try {
    if (await storage.getItem(DEMO_SESSION_KEY) !== DEMO_USER_ID) {
      throw new ChatFailure('NOT_AUTHENTICATED', 'Sign in to your account to open conversations.');
    }
    return DEMO_USER_ID;
  } catch (error) {
    if (error instanceof ChatFailure) throw error;
    throw unavailableChatFailure();
  }
}

function findFixture(conversationId: unknown) {
  if (typeof conversationId !== 'string') {
    throw new ChatFailure('FORBIDDEN', 'This conversation is not available.');
  }
  return fixtureById.get(conversationId) ?? null;
}

function isAuthorizedFixture(
  fixture: NonNullable<ReturnType<typeof findFixture>>,
  actorUserId: string,
  connections: CommunityConnectionSnapshot,
  blockedUserIds: readonly string[],
): boolean {
  return fixture.connectionStatus === 'accepted'
    && fixture.memberUserIds.includes(actorUserId)
    && fixture.memberUserIds.includes(fixture.peerUserId)
    && connections.accepted.some((entry) => entry.userId === fixture.peerUserId)
    && !blockedUserIds.includes(fixture.peerUserId);
}

function requireAuthorizedFixture(
  fixture: ReturnType<typeof findFixture>,
  actorUserId: string,
  connections: CommunityConnectionSnapshot,
  blockedUserIds: readonly string[],
) {
  if (!fixture || !isAuthorizedFixture(fixture, actorUserId, connections, blockedUserIds)) {
    throw new ChatFailure('FORBIDDEN', 'This conversation is no longer available.');
  }
  return fixture;
}

/**
 * Device-local fixture implementation. It is selected only with a development demo session;
 * the app never creates a network channel or exposes real-user chat through this repository.
 */
export class DemoChatRepository implements ChatRepository {
  readonly mode = 'demo' as const;

  constructor(
    private readonly storage: KeyValueStorage,
    private readonly connectionsRepository: CommunityConnectionsRepository,
  ) {}

  async listConversations(): Promise<ChatConversationSummary[]> {
    return this.runExclusive(async () => {
      const actorUserId = await requireDemoActor(this.storage);
      const [state, connections, blockedUserIds] = await Promise.all([
        readState(this.storage),
        this.connectionsRepository.getConnections(),
        getDemoBlockedUserIds(this.storage),
      ]);
      const accepted = DEMO_CHAT_FIXTURES.filter((fixture) => isAuthorizedFixture(
        fixture,
        actorUserId,
        connections,
        blockedUserIds,
      ));

      return accepted.map((fixture) => {
        const messages = threadMessages(fixture.conversationId, fixture.messages, state);
        const lastMessage = messages[messages.length - 1] ?? null;
        const hasUnread = !state.readConversationIds.includes(fixture.conversationId)
          && messages.some((message) => message.senderUserId !== actorUserId);
        return {
          conversationId: fixture.conversationId,
          peerUserId: fixture.peerUserId,
          displayName: fixture.displayName,
          campusLabel: fixture.campusLabel,
          latestMessagePreview: lastMessage?.body ?? null,
          updatedAt: lastMessage?.createdAt ?? '2026-11-29T00:00:00.000Z',
          hasUnread,
        };
      }).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    });
  }

  async getConversation(conversationId: string): Promise<ChatThread> {
    return this.runExclusive(async () => {
      const actorUserId = await requireDemoActor(this.storage);
      const fixture = findFixture(conversationId);
      const [state, connections, blockedUserIds] = await Promise.all([
        readState(this.storage),
        this.connectionsRepository.getConnections(),
        getDemoBlockedUserIds(this.storage),
      ]);
      const authorized = requireAuthorizedFixture(fixture, actorUserId, connections, blockedUserIds);
      return {
        conversationId: authorized.conversationId,
        peerUserId: authorized.peerUserId,
        displayName: authorized.displayName,
        campusLabel: authorized.campusLabel,
        messages: threadMessages(authorized.conversationId, authorized.messages, state),
        olderCursor: null,
      };
    });
  }

  /** Demo threads are fixed fixtures; there is no older history to page. */
  async loadOlderMessages(_conversationId: string, _before: { createdAt: string; id: string }): Promise<{ messages: ChatMessage[]; nextCursor: null }> {
    return { messages: [], nextCursor: null };
  }

  async openConversation(peerUserId: string): Promise<string> {
    return this.runExclusive(async () => {
      const actorUserId = await requireDemoActor(this.storage);
      const connections = await this.connectionsRepository.getConnections();
      const accepted = connections.accepted.some((entry) => entry.userId === peerUserId);
      const fixture = DEMO_CHAT_FIXTURES.find((item) => item.peerUserId === peerUserId);
      if (!accepted || !fixture) throw new ChatFailure('FORBIDDEN', 'Messaging is available only with accepted community connections.');
      const blockedUserIds = await getDemoBlockedUserIds(this.storage);
      requireAuthorizedFixture(fixture, actorUserId, connections, blockedUserIds);
      return fixture.conversationId;
    });
  }

  async markRead(conversationId: string): Promise<void> {
    await this.runExclusive(async () => {
      const actorUserId = await requireDemoActor(this.storage);
      const fixture = findFixture(conversationId);
      const [state, connections, blockedUserIds] = await Promise.all([
        readState(this.storage),
        this.connectionsRepository.getConnections(),
        getDemoBlockedUserIds(this.storage),
      ]);
      const authorized = requireAuthorizedFixture(fixture, actorUserId, connections, blockedUserIds);
      if (state.readConversationIds.includes(authorized.conversationId)) return;
      state.readConversationIds.push(authorized.conversationId);
      await persistState(this.storage, state);
    });
  }

  async sendMessage(input: {
    conversationId: string;
    body: string;
    idempotencyKey: string;
  }): Promise<ChatSendResult> {
    if (!input || typeof input !== 'object') {
      throw new ChatFailure('INVALID_INPUT', 'This message could not be sent. Review it and try again.');
    }
    const body = validateMessageBody(input.body);
    if (!isIdempotencyKey(input.idempotencyKey)) {
      throw new ChatFailure('INVALID_INPUT', 'This message could not be sent. Review it and try again.');
    }

    return this.runExclusive(async () => {
      const actorUserId = await requireDemoActor(this.storage);
      const fixture = findFixture(input.conversationId);
      const [state, connections, blockedUserIds] = await Promise.all([
        readState(this.storage),
        this.connectionsRepository.getConnections(),
        getDemoBlockedUserIds(this.storage),
      ]);
      const authorized = requireAuthorizedFixture(fixture, actorUserId, connections, blockedUserIds);

      const replay = state.ledger.find((entry) => entry.idempotencyKey === input.idempotencyKey);
      if (replay) {
        const savedMessage = state.messages.find((message) => message.id === replay.messageId);
        if (!savedMessage) {
          throw new ChatFailure('INVALID_DATA', 'The saved retry record is incomplete. No message was changed.');
        }
        if (savedMessage.conversationId !== authorized.conversationId || savedMessage.body !== body) {
          throw new ChatFailure('CONFLICT', 'That retry key was already used for a different message.');
        }
        return { message: copyMessage(savedMessage), idempotent: true };
      }

      const messagesInConversation = state.messages.filter((message) => message.conversationId === authorized.conversationId);
      const seededCount = authorized.messages.length;
      if (seededCount + messagesInConversation.length >= DEMO_CHAT_MAX_MESSAGES_PER_CONVERSATION) {
        throw new ChatFailure('UNAVAILABLE', 'This conversation has reached its message limit.');
      }

      const message: ChatMessage = {
        id: nextMessageId(state.nextMessageNumber++),
        conversationId: authorized.conversationId,
        senderUserId: actorUserId,
        body,
        createdAt: new Date().toISOString(),
      };
      state.messages.push(message);
      state.ledger.push({ idempotencyKey: input.idempotencyKey, messageId: message.id });
      await persistState(this.storage, state);
      return { message: copyMessage(message), idempotent: false };
    });
  }

  private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const previous = storageQueues.get(this.storage) ?? Promise.resolve();
    const result = previous.then(operation);
    storageQueues.set(this.storage, result.then(() => undefined, () => undefined));
    return result;
  }
}
