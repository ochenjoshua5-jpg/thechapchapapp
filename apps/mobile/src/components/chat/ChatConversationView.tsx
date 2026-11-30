import { ChevronLeft, UserRound } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { DEMO_USER_ID } from '@/src/auth/demoAuthRepository';
import { ChatFailure } from '@/src/chat/errors';
import type { ChatMessage, ChatRepository, ChatThread } from '@/src/chat/types';
import { ChatComposer } from '@/src/components/chat/ChatComposer';
import { MessageBubble } from '@/src/components/chat/MessageBubble';
import { Button } from '@/src/components/Button';
import { designTokens } from '@/src/theme/tokens';
import { createIdempotencyKey } from '@/src/ugc/idempotency';

type ChatConversationViewProps = {
  conversationId: string;
  repository: ChatRepository;
  onBack: () => void;
  onUpdated: () => void;
  onAccessRevoked: () => void;
};

type SendFailure = {
  message: string;
  retryable: boolean;
};

function initials(name: string): string {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0]?.toUpperCase() ?? '').join('');
}

function getFailure(error: unknown): SendFailure {
  if (error instanceof ChatFailure) {
    return { message: error.message, retryable: error.retryable };
  }
  return { message: 'Your message was not sent. Your text is still here; retry safely.', retryable: true };
}

export function ChatConversationView({
  conversationId,
  repository,
  onBack,
  onUpdated,
  onAccessRevoked,
}: ChatConversationViewProps) {
  const [thread, setThread] = useState<ChatThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadFailure, setLoadFailure] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const draftRef = useRef('');
  const idempotencyKeyRef = useRef<string | null>(null);
  const [sendState, setSendState] = useState<'idle' | 'sending' | 'failed'>('idle');
  const [sendFailure, setSendFailure] = useState<SendFailure | null>(null);
  const [pendingMessage, setPendingMessage] = useState<ChatMessage | null>(null);
  const sendInFlight = useRef(false);
  const loadSequence = useRef(0);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const loadThread = useCallback(async () => {
    const request = ++loadSequence.current;
    setLoading(true);
    setLoadFailure(null);
    try {
      const loaded = await repository.getConversation(conversationId);
      try {
        await repository.markRead(conversationId);
      } catch (error) {
        if (error instanceof ChatFailure && error.code === 'FORBIDDEN') {
          onAccessRevoked();
          return;
        }
      }
      if (loadSequence.current !== request) return;
      setThread(loaded);
      onUpdated();
    } catch (error) {
      if (loadSequence.current !== request) return;
      if (error instanceof ChatFailure && error.code === 'FORBIDDEN') {
        onAccessRevoked();
        return;
      }
      setThread(null);
      setLoadFailure(error instanceof ChatFailure
        ? error.message
        : 'This conversation could not be opened. Check the local demo and try again.');
    } finally {
      if (loadSequence.current === request) setLoading(false);
    }
  }, [conversationId, onAccessRevoked, onUpdated, repository]);

  useEffect(() => {
    const timer = setTimeout(() => void loadThread(), 0);
    return () => {
      clearTimeout(timer);
      loadSequence.current += 1;
    };
  }, [loadThread]);

  const changeDraft = useCallback((value: string) => {
    if (sendState === 'failed' && value !== draftRef.current) {
      idempotencyKeyRef.current = null;
      setSendState('idle');
      setSendFailure(null);
      setPendingMessage(null);
    }
    draftRef.current = value;
    setDraft(value);
  }, [sendState]);

  const send = useCallback(async () => {
    if (sendInFlight.current || !thread) return;
    const body = draftRef.current.trim();
    if (body.length === 0 || Array.from(body).length > 500) return;
    const idempotencyKey = idempotencyKeyRef.current ?? createIdempotencyKey();
    idempotencyKeyRef.current = idempotencyKey;
    sendInFlight.current = true;
    setSendState('sending');
    setSendFailure(null);
    setPendingMessage({
      id: `pending-${idempotencyKey}`,
      conversationId,
      senderUserId: DEMO_USER_ID,
      body,
      createdAt: new Date().toISOString(),
    });
    draftRef.current = '';
    setDraft('');

    try {
      await repository.sendMessage({ conversationId, body, idempotencyKey });
      const updatedThread = await repository.getConversation(conversationId);
      await repository.markRead(conversationId);
      setThread(updatedThread);
      setPendingMessage(null);
      setSendFailure(null);
      setSendState('idle');
      idempotencyKeyRef.current = null;
      onUpdated();
    } catch (error) {
      if (error instanceof ChatFailure && error.code === 'FORBIDDEN') {
        setPendingMessage(null);
        onAccessRevoked();
        return;
      }
      const failure = getFailure(error);
      draftRef.current = body;
      setDraft(body);
      setPendingMessage(null);
      setSendFailure(failure);
      setSendState('failed');
    } finally {
      sendInFlight.current = false;
    }
  }, [conversationId, onAccessRevoked, onUpdated, repository, thread]);

  const retrySend = useCallback(() => {
    if (sendState !== 'failed' || !sendFailure?.retryable) return;
    void send();
  }, [send, sendFailure?.retryable, sendState]);

  const messages = thread?.messages ?? [];
  const renderedMessages = pendingMessage ? [...messages, pendingMessage] : messages;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container} testID="chat-conversation">
      <View style={styles.header}>
        <Pressable accessibilityLabel="Back to Chats" accessibilityRole="button" onPress={onBack} style={styles.backButton}>
          <ChevronLeft color={designTokens.provisional.colors.foreground} size={24} />
        </Pressable>
        <View accessible={false} style={styles.avatar}>
          {thread ? <Text style={styles.avatarText}>{initials(thread.displayName)}</Text> : <UserRound color="#7049D8" size={19} />}
        </View>
        <View style={styles.headerCopy}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.personName}>{thread?.displayName ?? 'Conversation'}</Text>
          <Text style={styles.headerNote}>Private synthetic demo conversation</Text>
        </View>
      </View>

      {loading ? (
        <View accessible accessibilityLabel="Loading conversation" accessibilityRole="progressbar" style={styles.loading}>
          <ActivityIndicator color={designTokens.verified.colors.primary} />
          <Text style={styles.mutedText}>Opening the private demo conversation…</Text>
        </View>
      ) : loadFailure ? (
        <View style={styles.errorState}>
          <Text accessibilityRole="alert" style={styles.errorText}>{loadFailure}</Text>
          <Button onPress={() => void loadThread()} variant="secondary">Try again</Button>
        </View>
      ) : thread ? (
        <>
          <ScrollView
            contentContainerStyle={[styles.messageList, renderedMessages.length === 0 && styles.messageListEmpty]}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            testID="chat-message-list"
          >
            <View style={styles.privateHint}>
              <Text style={styles.privateHintText}>Only text messages in this local demo. No calls or attachments.</Text>
            </View>
            {renderedMessages.length === 0 ? (
              <View style={styles.emptyThread}>
                <Text accessibilityRole="header" style={styles.emptyTitle}>No messages yet</Text>
                <Text style={styles.mutedText}>This accepted demo connection has a private text thread ready when you are.</Text>
              </View>
            ) : renderedMessages.map((message) => (
              <MessageBubble
                deliveryState={pendingMessage?.id === message.id ? 'sending' : 'sent'}
                isOwnMessage={message.senderUserId === DEMO_USER_ID}
                key={message.id}
                message={message}
              />
            ))}
          </ScrollView>

          {sendFailure ? (
            <View accessibilityLiveRegion="assertive" style={styles.sendFailure} testID="chat-send-failure">
              <Text accessibilityRole="alert" style={styles.errorText}>Message not sent</Text>
              <Text style={styles.mutedText}>{sendFailure.message}</Text>
              {sendFailure.retryable ? <Button accessibilityLabel="Retry sending message" onPress={retrySend} variant="secondary">Retry</Button> : null}
            </View>
          ) : null}
          <ChatComposer
            onChangeText={changeDraft}
            onSend={() => void send()}
            sending={sendState === 'sending'}
            value={draft}
          />
        </>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 9,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomColor: '#EEEAF4',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 10,
    minHeight: 62,
    paddingHorizontal: 6,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 40,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#EEE8FF',
    borderColor: '#DCD0FF',
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatarText: {
    color: '#6944CE',
    fontSize: 12,
    fontWeight: '800',
  },
  headerCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  personName: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 15,
    fontWeight: '700',
  },
  headerNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
  },
  loading: {
    alignItems: 'center',
    flex: 1,
    gap: 10,
    justifyContent: 'center',
  },
  errorState: {
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  messageList: {
    flexGrow: 1,
    paddingHorizontal: 6,
    paddingVertical: 12,
  },
  messageListEmpty: {
    justifyContent: 'center',
  },
  privateHint: {
    alignSelf: 'center',
    backgroundColor: '#F4F0FB',
    borderRadius: 14,
    marginBottom: 13,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  privateHintText: {
    color: '#696375',
    fontSize: 10,
    textAlign: 'center',
  },
  emptyThread: {
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 22,
  },
  emptyTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '700',
  },
  mutedText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  errorText: {
    color: '#8D2941',
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  sendFailure: {
    backgroundColor: '#FFF4F6',
    borderColor: '#F1D6DE',
    borderRadius: 14,
    borderWidth: 1,
    gap: 5,
    padding: 10,
  },
});
