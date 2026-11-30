import { LockKeyhole, Search } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { AuthMode } from '@/src/auth/types';
import { ChatFailure } from '@/src/chat/errors';
import type { ChatConversationSummary, ChatRepository } from '@/src/chat/types';
import { AppShell } from '@/src/components/AppShell';
import { Button } from '@/src/components/Button';
import { ChatConversationView } from '@/src/components/chat/ChatConversationView';
import { ChatListRow } from '@/src/components/chat/ChatListRow';
import { designTokens } from '@/src/theme/tokens';

type ChatScreenProps = {
  mode: AuthMode;
  isDemoSession: boolean;
  repository: ChatRepository;
  refreshKey?: number;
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
  repository,
  refreshKey = 0,
  isFocused = true,
  onOpenConnections,
}: ChatScreenProps) {
  const canOpenSyntheticChat = mode === 'demo' && isDemoSession && repository.mode === 'demo';
  const [conversations, setConversations] = useState<ChatConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(canOpenSyntheticChat);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ListFilter>('all');
  const requestSequence = useRef(0);

  const loadConversations = useCallback(async (showLoading = true) => {
    const request = ++requestSequence.current;
    if (!canOpenSyntheticChat) {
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
      setActiveConversationId((current) => current && !loaded.some((item) => item.conversationId === current) ? null : current);
    } catch (error) {
      if (requestSequence.current !== request) return;
      setFailure(error instanceof ChatFailure
        ? error.message
        : 'Your synthetic conversations could not be loaded. Try again.');
    } finally {
      if (requestSequence.current === request) {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    }
  }, [canOpenSyntheticChat, repository]);

  useEffect(() => {
    if (!canOpenSyntheticChat) return undefined;
    const timer = setTimeout(() => void loadConversations(), 0);
    return () => {
      clearTimeout(timer);
      requestSequence.current += 1;
    };
  }, [canOpenSyntheticChat, loadConversations, refreshKey]);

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
    <AppShell backendMode={mode} title="Chats" subtitle={canOpenSyntheticChat ? 'Private text threads with accepted demo connections' : 'Private messaging is off for real accounts'}>
      {!canOpenSyntheticChat ? (
        <View style={styles.disabledCard} testID="chat-disabled-gate">
          <View style={styles.lockIcon}><LockKeyhole color="#6944CE" size={21} /></View>
          <Text accessibilityRole="header" style={styles.disabledTitle}>Chat is off</Text>
          <Text style={styles.disabledCopy}>Real teen accounts cannot open or send messages in this build. Chat is available only in the local synthetic demo.</Text>
          <Text style={styles.disabledFootnote}>No public stranger-message route is available.</Text>
        </View>
      ) : activeConversationId ? (
        <ChatConversationView
          conversationId={activeConversationId}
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
            <Search color="#8C8796" size={18} />
            <TextInput
              accessibilityLabel="Search demo conversations"
              onChangeText={setSearch}
              placeholder="Search accepted conversations"
              placeholderTextColor="#898492"
              returnKeyType="search"
              style={styles.searchInput}
              testID="chat-search"
              value={search}
            />
          </View>
          <View style={styles.filterRow}>
            <ChatFilterChip label="All" selected={filter === 'all'} onPress={() => setFilter('all')} />
            <ChatFilterChip label="Unread" selected={filter === 'unread'} onPress={() => setFilter('unread')} />
            <Text style={styles.demoLabel}>LOCAL DEMO</Text>
          </View>

          {isLoading ? (
            <View accessible accessibilityLabel="Loading conversations" accessibilityRole="progressbar" style={styles.loadingState}>
              <ActivityIndicator color={designTokens.verified.colors.primary} />
              <Text style={styles.mutedText}>Checking accepted demo connections…</Text>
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
              <View style={styles.emptyIcon}><LockKeyhole color="#7049D8" size={23} /></View>
              <Text accessibilityRole="header" style={styles.emptyTitle}>No accepted conversations yet</Text>
              <Text style={styles.mutedText}>Only a fictional connection you have accepted in Mukwanos can appear here. There is no search-for-strangers or start-new-chat action.</Text>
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
    backgroundColor: '#FFFFFF',
    borderColor: '#EAE6F3',
    borderRadius: 22,
    borderWidth: 1,
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 24,
  },
  lockIcon: {
    alignItems: 'center',
    backgroundColor: '#EEE8FF',
    borderRadius: 26,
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
    color: '#635487',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  listContainer: {
    flex: 1,
    gap: 12,
  },
  searchBox: {
    alignItems: 'center',
    backgroundColor: '#F0EBFF',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 9,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  searchInput: {
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    fontSize: 14,
    minHeight: 44,
    paddingVertical: 8,
  },
  filterRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    alignItems: 'center',
    backgroundColor: '#F5F3F8',
    borderRadius: 18,
    justifyContent: 'center',
    minHeight: 36,
    paddingHorizontal: 15,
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
    color: '#FFFFFF',
  },
  demoLabel: {
    color: '#6F648A',
    flex: 1,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
    textAlign: 'right',
  },
  conversationList: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EFEAF5',
    borderRadius: 17,
    borderWidth: 1,
    flexGrow: 1,
    overflow: 'hidden',
  },
  loadingState: {
    alignItems: 'center',
    flex: 1,
    gap: 10,
    justifyContent: 'center',
  },
  errorState: {
    backgroundColor: '#FFFFFF',
    borderColor: '#F1D6DE',
    borderRadius: 17,
    borderWidth: 1,
    gap: 12,
    justifyContent: 'center',
    padding: 16,
  },
  errorText: {
    color: '#8D2941',
    fontSize: 13,
    lineHeight: 19,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#EAE6F3',
    borderRadius: 22,
    borderWidth: 1,
    flex: 1,
    gap: 13,
    justifyContent: 'center',
    padding: 23,
  },
  emptyIcon: {
    alignItems: 'center',
    backgroundColor: '#EFE9FF',
    borderRadius: 26,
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
