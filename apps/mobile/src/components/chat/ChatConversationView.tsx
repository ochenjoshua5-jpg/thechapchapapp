import { ChevronLeft, UserRound } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from 'react-native';

import { ChatFailure } from '@/src/chat/errors';
import type { ChatMessage, ChatRepository, ChatThread } from '@/src/chat/types';
import { ChatComposer } from '@/src/components/chat/ChatComposer';
import { MessageBubble } from '@/src/components/chat/MessageBubble';
import { Button } from '@/src/components/Button';
import { designTokens } from '@/src/theme/tokens';
import { createIdempotencyKey } from '@/src/ugc/idempotency';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

type ChatConversationViewProps = {
  conversationId: string;
  /** Auth-derived id of the signed-in viewer; used only to align the viewer's own bubbles. */
  currentUserId: string | null;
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
  currentUserId,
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
  const stickToEnd = useRef(true);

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
        : 'This conversation could not be opened. Try again.');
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

  // Refresh signal only: the callback re-reads through the RPCs, so broadcasts carry no message content.
  const refreshFromServer = useCallback(() => {
    if (sendInFlight.current) return;
    void loadThread();
  }, [loadThread]);

  useEffect(() => {
    if (!repository.subscribe) return undefined;
    return repository.subscribe(conversationId, refreshFromServer);
  }, [conversationId, refreshFromServer, repository]);

  const [loadingOlder, setLoadingOlder] = useState(false);
  const olderCursor = thread?.olderCursor ?? null;
  const loadOlder = useCallback(async () => {
    if (!olderCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await repository.loadOlderMessages(conversationId, olderCursor);
      setThread((current) => current ? {
        ...current,
        messages: [...page.messages, ...current.messages.filter((item) => !page.messages.some((older) => older.id === item.id))],
        olderCursor: page.nextCursor,
      } : current);
    } catch (error) {
      if (error instanceof ChatFailure && error.code === 'FORBIDDEN') onAccessRevoked();
      else setLoadFailure('Earlier messages could not be loaded. Try again.');
    } finally {
      setLoadingOlder(false);
    }
  }, [conversationId, loadingOlder, olderCursor, onAccessRevoked, repository]);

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
      senderUserId: currentUserId ?? '',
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
  }, [conversationId, currentUserId, onAccessRevoked, onUpdated, repository, thread]);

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
          {thread ? <Text style={styles.avatarText}>{initials(thread.displayName)}</Text> : <UserRound color={designTokens.colors.primaryStrong} size={19} />}
        </View>
        <View style={styles.headerCopy}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.personName}>{thread?.displayName ?? 'Conversation'}</Text>
          <Text style={styles.headerNote}>Private conversation</Text>
        </View>
      </View>

      {loading ? (
        <View accessible accessibilityLabel="Loading conversation" accessibilityRole="progressbar" style={styles.loading}>
          <LoadingIndicator color={designTokens.verified.colors.primary} />
          <Text style={styles.mutedText}>Opening conversation…</Text>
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
            onContentSizeChange={() => {
              if (stickToEnd.current) scrollRef.current?.scrollToEnd({ animated: false });
            }}
            onScroll={(event) => {
              const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
              stickToEnd.current = contentOffset.y + layoutMeasurement.height >= contentSize.height - 48;
            }}
            scrollEventThrottle={120}
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            testID="chat-message-list"
          >
            <View style={styles.privateHint}>
              <Text style={styles.privateHintText}>Text messages only. Calls and attachments are not available.</Text>
            </View>
            {thread.olderCursor ? (
              <Pressable
                accessibilityLabel="Load earlier messages"
                accessibilityRole="button"
                accessibilityState={{ busy: loadingOlder, disabled: loadingOlder }}
                disabled={loadingOlder}
                onPress={() => void loadOlder()}
                style={styles.loadOlder}
              >
                <Text style={styles.loadOlderText}>{loadingOlder ? 'Loading earlier messages…' : 'Load earlier messages'}</Text>
              </Pressable>
            ) : null}
            {renderedMessages.length === 0 ? (
              <View style={styles.emptyThread}>
                <Text accessibilityRole="header" style={styles.emptyTitle}>No messages yet</Text>
                <Text style={styles.mutedText}>Your private conversation is ready when you are.</Text>
              </View>
            ) : renderedMessages.map((message) => (
              <MessageBubble
                deliveryState={pendingMessage?.id === message.id ? 'sending' : 'sent'}
                isOwnMessage={currentUserId !== null && message.senderUserId === currentUserId}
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
  loadOlder: {
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 16,
  },
  loadOlderText: {
    color: designTokens.colors.primaryStrong,
    fontSize: 14,
    fontWeight: '600',
  },
  container: {
    flex: 1,
    gap: designTokens.spacing.sm,
  },
  header: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderBottomColor: designTokens.colors.borderSubtle,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    minHeight: 62,
    paddingHorizontal: designTokens.spacing.xs,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: designTokens.radii.large,
    height: designTokens.dimensions.iconButtonSize,
    justifyContent: 'center',
    width: designTokens.dimensions.iconButtonSize,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.large,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatarText: {
    color: designTokens.colors.primaryStrong,
    fontSize: 12,
    fontWeight: '800',
  },
  headerCopy: {
    flex: 1,
    gap: designTokens.spacing.xxs,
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
    gap: designTokens.spacing.sm,
    justifyContent: 'center',
  },
  errorState: {
    flex: 1,
    gap: designTokens.spacing.md,
    justifyContent: 'center',
    paddingHorizontal: designTokens.spacing.lg,
  },
  messageList: {
    flexGrow: 1,
    paddingHorizontal: designTokens.spacing.xs,
    paddingVertical: designTokens.spacing.md,
  },
  messageListEmpty: {
    justifyContent: 'center',
  },
  privateHint: {
    alignSelf: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.control,
    marginBottom: designTokens.spacing.md,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  privateHintText: {
    color: designTokens.colors.mutedStrong,
    fontSize: 10,
    textAlign: 'center',
  },
  emptyThread: {
    alignItems: 'center',
    gap: designTokens.spacing.sm,
    paddingHorizontal: designTokens.spacing.xxl,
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
    color: designTokens.colors.dangerStrong,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 19,
  },
  sendFailure: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.sm,
  },
});
