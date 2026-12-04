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

export type ChatCursor = { createdAt: string; id: string };

export type ChatThread = {
  conversationId: string;
  peerUserId: string;
  displayName: string;
  campusLabel: string;
  messages: ChatMessage[];
  /** Cursor for the next older page, or null when the thread start is loaded. */
  olderCursor: ChatCursor | null;
};

export type ChatSendResult = {
  message: ChatMessage;
  idempotent: boolean;
};

export type ChatRepositoryMode = 'demo' | 'supabase' | 'disabled';

/** Chat methods never accept an actor ID; adapters derive the current actor from their trusted session. */
export type ChatRepository = {
  readonly mode: ChatRepositoryMode;
  listConversations(): Promise<ChatConversationSummary[]>;
  getConversation(conversationId: string): Promise<ChatThread>;
  markRead(conversationId: string): Promise<void>;
  /** Opens (or returns) the 1:1 thread with an accepted community connection. */
  openConversation(peerUserId: string): Promise<string>;
  loadOlderMessages(conversationId: string, before: ChatCursor): Promise<{ messages: ChatMessage[]; nextCursor: ChatCursor | null }>;
  /** Optional push-style refresh. Adapters without realtime omit it; callers then poll. Returns an unsubscribe function. */
  subscribe?(conversationId: string, onChange: () => void): () => void;
  sendMessage(input: {
    conversationId: string;
    body: string;
    idempotencyKey: string;
  }): Promise<ChatSendResult>;
};
