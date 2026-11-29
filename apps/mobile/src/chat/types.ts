export type ChatMessage = {
  id: string;
  conversationId: string;
  senderUserId: string;
  body: string;
  createdAt: string;
};

export type ChatConversationSummary = {
  conversationId: string;
  peerUserId: string;
  displayName: string;
  campusLabel: string;
  latestMessagePreview: string | null;
  updatedAt: string;
  hasUnread: boolean;
};

export type ChatThread = {
  conversationId: string;
  peerUserId: string;
  displayName: string;
  campusLabel: string;
  messages: ChatMessage[];
};

export type ChatSendResult = {
  message: ChatMessage;
  idempotent: boolean;
};

export type ChatRepositoryMode = 'demo' | 'disabled';

/** Chat methods never accept an actor ID; adapters derive the current actor from their trusted session. */
export type ChatRepository = {
  readonly mode: ChatRepositoryMode;
  listConversations(): Promise<ChatConversationSummary[]>;
  getConversation(conversationId: string): Promise<ChatThread>;
  markRead(conversationId: string): Promise<void>;
  sendMessage(input: {
    conversationId: string;
    body: string;
    idempotencyKey: string;
  }): Promise<ChatSendResult>;
};
