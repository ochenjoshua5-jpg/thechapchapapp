import { disabledChatFailure } from '@/src/chat/errors';
import type { ChatRepository, ChatSendResult, ChatThread, ChatConversationSummary } from '@/src/chat/types';

/** Fail-closed adapter used for every non-demo auth mode. */
export class DisabledChatRepository implements ChatRepository {
  readonly mode = 'disabled' as const;

  async listConversations(): Promise<ChatConversationSummary[]> {
    throw disabledChatFailure();
  }

  async getConversation(_conversationId: string): Promise<ChatThread> {
    throw disabledChatFailure();
  }

  async markRead(_conversationId: string): Promise<void> {
    throw disabledChatFailure();
  }

  async sendMessage(_input: {
    conversationId: string;
    body: string;
    idempotencyKey: string;
  }): Promise<ChatSendResult> {
    throw disabledChatFailure();
  }
}
