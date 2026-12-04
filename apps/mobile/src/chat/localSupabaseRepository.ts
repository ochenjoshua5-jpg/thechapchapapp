import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';

import { ChatFailure } from '@/src/chat/errors';
import type {
  ChatConversationSummary,
  ChatCursor,
  ChatMessage,
  ChatRepository,
  ChatSendResult,
  ChatThread,
} from '@/src/chat/types';
import { isIdempotencyKey } from '@/src/ugc/idempotency';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BODY_LENGTH = 500;
const MAX_NAME_LENGTH = 40;
const POLL_INTERVAL_MS = 15_000;
const HISTORY_PAGE_SIZE = 30;

type Row = Record<string, unknown>;

function isRecord(value: unknown): value is Row {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function invalidData(): ChatFailure {
  return new ChatFailure('INVALID_DATA', 'Messages could not be read. Refresh and try again.', true);
}

function requireUuid(value: unknown): string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) throw invalidData();
  return value;
}

function requireText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string' || Array.from(value).length > maxLength) throw invalidData();
  return value;
}

function requireTimestamp(value: unknown): string {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) throw invalidData();
  return value;
}

function toMessage(value: unknown): ChatMessage {
  if (!isRecord(value)) throw invalidData();
  return {
    id: requireUuid(value.id),
    conversationId: requireUuid(value.conversationId),
    senderUserId: requireUuid(value.senderUserId),
    body: requireText(value.body, MAX_BODY_LENGTH),
    createdAt: requireTimestamp(value.createdAt),
  };
}

function toCursor(value: unknown): ChatCursor | null {
  if (value === null || value === undefined) return null;
  if (!isRecord(value)) throw invalidData();
  return { createdAt: requireTimestamp(value.createdAt), id: requireUuid(value.id) };
}

function toSummary(value: unknown): ChatConversationSummary {
  if (!isRecord(value)) throw invalidData();
  return {
    conversationId: requireUuid(value.conversationId),
    peerUserId: requireUuid(value.peerUserId),
    displayName: requireText(value.displayName, MAX_NAME_LENGTH),
    campusLabel: requireText(value.campusLabel, 80),
    latestMessagePreview: value.latestMessagePreview === null ? null : requireText(value.latestMessagePreview, 80),
    updatedAt: requireTimestamp(value.updatedAt),
    hasUnread: value.hasUnread === true,
  };
}

function mapChatError(error: unknown): ChatFailure {
  if (isRecord(error) && typeof error.code === 'string') {
    const message = typeof error.message === 'string' ? error.message.toLowerCase() : '';
    if (error.code === '42501') {
      return message.includes('authentication required')
        ? new ChatFailure('NOT_AUTHENTICATED', 'Sign in to use messages.')
        : new ChatFailure('FORBIDDEN', 'Messaging is not available for this conversation.');
    }
    if (error.code === '53400') {
      return new ChatFailure('RATE_LIMITED', 'You are sending messages too quickly. Wait a moment and try again.', true);
    }
    if (error.code === '22023') {
      if (message.includes('already used')) {
        return new ChatFailure('CONFLICT', 'That message was already handled. Refresh the conversation.');
      }
      return new ChatFailure('INVALID_INPUT', 'That message is not valid. Check it and try again.');
    }
  }
  return new ChatFailure('UNAVAILABLE', 'Messages are unavailable right now. Please try again.', true);
}

function validateUuid(value: string): void {
  if (!UUID_PATTERN.test(value)) throw new ChatFailure('INVALID_INPUT', 'That conversation is not valid. Refresh and try again.');
}

function validateKey(value: string): void {
  if (!isIdempotencyKey(value)) throw new ChatFailure('INVALID_INPUT', 'Message key is not valid. Try sending again.');
}

function sortOldestFirst(messages: ChatMessage[]): ChatMessage[] {
  return [...messages].sort((a, b) => (a.createdAt === b.createdAt ? a.id.localeCompare(b.id) : a.createdAt.localeCompare(b.createdAt)));
}

/**
 * Supabase-backed private chat. Access is decided entirely in SQL (accepted connection,
 * no block in either direction, active account). Realtime is used only as a refresh
 * signal; every read still goes through the RPCs, and polling covers dropped sockets.
 */
export class LocalSupabaseChatRepository implements ChatRepository {
  readonly mode = 'supabase' as const;

  constructor(private readonly client: SupabaseClient) {}

  async listConversations(): Promise<ChatConversationSummary[]> {
    const { data, error } = await this.client.rpc('chat_list_conversations');
    if (error) throw mapChatError(error);
    if (!Array.isArray(data)) throw invalidData();
    return data.map(toSummary);
  }

  async getConversation(conversationId: string): Promise<ChatThread> {
    validateUuid(conversationId);
    const { data, error } = await this.client.rpc('chat_get_messages', {
      p_conversation_id: conversationId,
      p_limit: HISTORY_PAGE_SIZE,
    });
    if (error) throw mapChatError(error);
    if (!isRecord(data) || !Array.isArray(data.items)) throw invalidData();
    const summary = await this.findSummary(conversationId);
    return {
      conversationId,
      peerUserId: summary.peerUserId,
      displayName: summary.displayName,
      campusLabel: summary.campusLabel,
      messages: sortOldestFirst(data.items.map(toMessage)),
      olderCursor: toCursor(data.nextCursor),
    };
  }

  async loadOlderMessages(conversationId: string, before: ChatCursor): Promise<{ messages: ChatMessage[]; nextCursor: ChatCursor | null }> {
    validateUuid(conversationId);
    requireTimestamp(before.createdAt);
    validateUuid(before.id);
    const { data, error } = await this.client.rpc('chat_get_messages', {
      p_conversation_id: conversationId,
      p_before_created_at: before.createdAt,
      p_before_id: before.id,
      p_limit: HISTORY_PAGE_SIZE,
    });
    if (error) throw mapChatError(error);
    if (!isRecord(data) || !Array.isArray(data.items)) throw invalidData();
    return { messages: sortOldestFirst(data.items.map(toMessage)), nextCursor: toCursor(data.nextCursor) };
  }

  async openConversation(peerUserId: string): Promise<string> {
    validateUuid(peerUserId);
    const { data, error } = await this.client.rpc('chat_open_conversation', { p_peer_user_id: peerUserId });
    if (error) throw mapChatError(error);
    return requireUuid(data);
  }

  async markRead(conversationId: string): Promise<void> {
    validateUuid(conversationId);
    const { error } = await this.client.rpc('chat_mark_read', { p_conversation_id: conversationId });
    if (error) throw mapChatError(error);
  }

  async sendMessage(input: { conversationId: string; body: string; idempotencyKey: string }): Promise<ChatSendResult> {
    validateUuid(input.conversationId);
    validateKey(input.idempotencyKey);
    const { data, error } = await this.client.rpc('chat_send_message', {
      p_conversation_id: input.conversationId,
      p_body: input.body,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) throw mapChatError(error);
    if (!isRecord(data)) throw invalidData();
    return { idempotent: data.idempotent === true, message: toMessage(data.message) };
  }

  /**
   * Realtime refresh signal plus a polling fallback. The callback never carries message data:
   * the UI re-reads through the RPCs, so a forged or stale broadcast cannot reveal content.
   */
  subscribe(conversationId: string, onChange: () => void): () => void {
    validateUuid(conversationId);
    let channel: RealtimeChannel | null = null;
    try {
      channel = this.client
        .channel(`chat:${conversationId}`, { config: { private: true } })
        .on('broadcast', { event: 'message' }, () => onChange())
        .subscribe();
    } catch {
      channel = null;
    }
    const timer = setInterval(onChange, POLL_INTERVAL_MS);
    return () => {
      clearInterval(timer);
      if (channel) void this.client.removeChannel(channel);
    };
  }

  private async findSummary(conversationId: string): Promise<ChatConversationSummary> {
    const list = await this.listConversations();
    const summary = list.find((item) => item.conversationId === conversationId);
    if (!summary) throw new ChatFailure('FORBIDDEN', 'Messaging is not available for this conversation.');
    return summary;
  }
}

