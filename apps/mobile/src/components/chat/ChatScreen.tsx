import { LockKeyhole, Search } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { AuthMode } from '@/src/auth/types';
import { ChatFailure } from '@/src/chat/errors';
import type { ChatConversationSummary, ChatRepository } from '@/src/chat/types';
import { AppShell } from '@/src/components/AppShell';
import { Button } from '@/src/components/Button';
import { ChatConversationView } from '@/src/components/chat/ChatConversationView';
import { ChatListRow } from '@/src/components/chat/ChatListRow';
import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

type ChatScreenProps = {
  mode: AuthMode;
  isDemoSession: boolean;
  currentUserId?: string | null;
  repository: ChatRepository;
  refreshKey?: number;
  initialConversationId?: string | null;
  isFocused?: boolean;
  onOpenConnections?: () => void;
};

type ListFilter = 'all' | 'unread';

function ChatFilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.filterChip, selected && styles.filterChipSelected]}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

export function ChatScreen({
  mode,
  isDemoSession,
  currentUserId = null,
  repository,
  refreshKey = 0,
  initialConversationId = null,
  isFocused = true,
  onOpenConnections,
}: ChatScreenProps) {
  // Demo sessions need the demo repository; real accounts need the Supabase repository.
  // Anything else (disabled repository, mismatched mode) stays closed.
  const canOpenChat = (mode === 'demo' && isDemoSession && repository.mode === 'demo')
    || (mode !== 'demo' && !isDemoSession && repository.mode === 'supabase' && currentUserId !== null);
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(canOpenChat);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ListFilter>('all');
  const requestSequence = useRef(0);

  const loadConversations = useCallback(async (showLoading = true) => {
    const request = ++requestSequence.current;
    if (!canOpenChat) {
      setConversations([]);
      setActiveConversationId(null);
      setIsLoading(false);
      setIsRefreshing(false);
      setFailure(null);
      return;
    }

    if (showLoading) setIsLoading(true);
    else setIsRefreshing(true);
    setFailure(null);
    try {
      const loaded = await repository.listConversations();
      if (requestSequence.current !== request) return;
      setConversations(loaded);
      setActiveConversationId((current) => {
        if (current && !loaded.some((item) => item.conversationId === current)) return null;
        if (!current && initialConversationId && loaded.some((item) => item.conversationId === initialConversationId)) return initialConversationId;
        return current;
      });
    } catch (error) {
      if (requestSequence.current !== request) return;
      setFailure(error instanceof ChatFailure
        ? error.message
        : 'Your conversations could not be loaded. Try again.');
    } finally {
      if (requestSequence.current === request) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [canOpenChat, initialConversationId, repository]);

  useEffect(() => {
    if (!canOpenChat) return undefined;
    const timer = setTimeout(() => void loadConversations(), 0);
    return () => {
      clearTimeout(timer);
      requestSequence.current += 1;
    };
  }, [canOpenChat, loadConversations, refreshKey]);

  const visibleConversations = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return conversations.filter((conversation) => (
      (filter === 'all' || conversation.hasUnread)
      && (!normalizedSearch
        || conversation.displayName.toLocaleLowerCase().includes(normalizedSearch)
        || (conversation.latestMessagePreview ?? '').toLocaleLowerCase().includes(normalizedSearch))
    ));
  }, [conversations, filter, search]);

  const refreshAfterConversationChange = useCallback(() => {
    void loadConversations(false);
  }, [loadConversations]);

  const closeUnavailableConversation = useCallback(() => {
    setActiveConversationId(null);
    void loadConversations(false);
  }, [loadConversations]);

  useEffect(() => {
    if (Platform.OS !== 'android' || !isFocused || !activeConversationId) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      closeUnavailableConversation();
      return true;
    });
    return () => subscription.remove();
  }, [activeConversationId, closeUnavailableConversation, isFocused]);

  return (
    <AppShell title="Chats" subtitle={canOpenChat ? 'Private text threads with accepted connections' : 'Private conversations'}>
      {!canOpenChat ? (
        <View style={styles.disabledCard} testID="chat-disabled-gate">
          <View style={styles.lockIcon}><LockKeyhole color={designTokens.colors.primaryStrong} size={21} /></View>
          <Text accessibilityRole="header" style={styles.disabledTitle}>Messaging unavailable</Text>
          <Text style={styles.disabledCopy}>Messaging is not available for this account yet. Conversations are limited to people you have accepted in Mukwanos.</Text>
          <Text style={styles.disabledFootnote}>You can’t start conversations with people you haven’t accepted.</Text>
        </View>
      ) : activeConversationId ? (
        <ChatConversationView
          conversationId={activeConversationId}
          currentUserId={currentUserId}
          key={activeConversationId}
          onAccessRevoked={closeUnavailableConversation}
          onBack={() => {
            setActiveConversationId(null);
            void loadConversations(false);
          }}
          onUpdated={refreshAfterConversationChange}
          repository={repository}
        />
      ) : (
        <View style={styles.listContainer}>
          <View style={styles.searchBox}>
            <Search color={designTokens.colors.mutedStrong} size={18} />
            <TextInput
              accessibilityLabel="Search conversations"
              onChangeText={setSearch}
              placeholder="Search accepted conversations"
              placeholderTextColor={designTokens.colors.muted}
              returnKeyType="search"
              style={styles.searchInput}
              testID="chat-search"
              value={search}
            />
          </View>
          <View style={styles.filterRow}>
            <ChatFilterChip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
            <ChatFilterChip label="Unread" selected={filter === 'unread'} onPress={() => setFilter('unread')} />
          </View>

          {isLoading ? (
            <View accessible accessibilityLabel="Loading conversations" accessibilityRole="progressbar" style={styles.loadingState}>
              <LoadingIndicator color={designTokens.verified.colors.primary} />
              <Text style={styles.mutedText}>Checking accepted connections…</Text>
            </View>
          ) : failure ? (
            <View style={styles.errorState}>
              <Text accessibilityRole="alert" style={styles.errorText}>{failure}</Text>
              <Button onPress={() => void loadConversations()} variant="secondary">Try again</Button>
            </View>
          ) : visibleConversations.length > 0 ? (
            <ScrollView
              contentContainerStyle={styles.conversationList}
              keyboardShouldPersistTaps="handled"
              refreshControl={<RefreshControl onRefresh={() => void loadConversations(false)} refreshing={isRefreshing} tintColor={designTokens.verified.colors.primary} />}
              showsVerticalScrollIndicator={false}
              testID="chat-list"
            >
              {visibleConversations.map((conversation) => (
                <ChatListRow
                  conversation={conversation}
                  key={conversation.conversationId}
                  onPress={() => setActiveConversationId(conversation.conversationId)}
                />
              ))}
            </ScrollView>
          ) : conversations.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}><LockKeyhole color={designTokens.colors.primaryStrong} size={23} /></View>
              <Text accessibilityRole="header" style={styles.emptyTitle}>No accepted conversations yet</Text>
              <Text style={styles.mutedText}>A conversation appears here after you accept a connection in Mukwanos. You can’t start chats with people you haven’t connected with.</Text>
              {onOpenConnections ? <Button onPress={onOpenConnections} variant="secondary">Open Mukwanos</Button> : null}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Text accessibilityRole="header" style={styles.emptyTitle}>No conversations match</Text>
              <Text style={styles.mutedText}>Try another search or switch back to All.</Text>
            </View>
          )}
        </View>
      )}
    </AppShell>
  );
}

const styles = StyleSheet.create({
  disabledCard: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.large,
    borderWidth: 1,
    flex: 1,
    gap: designTokens.spacing.md,
    justifyContent: 'center',
    padding: designTokens.spacing.xxl,
  },
  lockIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.large,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  disabledTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 21,
    fontWeight: '800',
    textAlign: 'center',
  },
  disabledCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  disabledFootnote: {
    color: designTokens.colors.mutedStrong,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  listContainer: {
    flex: 1,
    gap: designTokens.spacing.md,
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.control,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    minHeight: 48,
    paddingHorizontal: designTokens.spacing.md,
  },
  searchInput: {
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    fontSize: 14,
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingVertical: designTokens.spacing.sm,
  },
  filterRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  filterChip: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surfaceSubtle,
    borderRadius: designTokens.radii.card,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.lg,
  },
  filterChipSelected: {
    backgroundColor: designTokens.verified.colors.primary,
  },
  filterChipText: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '600',
  },
  filterChipTextSelected: {
    color: designTokens.colors.white,
  },
  conversationList: {
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexGrow: 1,
    overflow: 'hidden',
  },
  loadingState: {
    alignItems: 'center',
    flex: 1,
    gap: designTokens.spacing.sm,
    justifyContent: 'center',
  },
  errorState: {
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    justifyContent: 'center',
    padding: designTokens.spacing.lg,
  },
  errorText: {
    color: designTokens.colors.dangerStrong,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.large,
    borderWidth: 1,
    flex: 1,
    gap: designTokens.spacing.md,
    justifyContent: 'center',
    padding: designTokens.spacing.xxl,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.large,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  emptyTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  mutedText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
