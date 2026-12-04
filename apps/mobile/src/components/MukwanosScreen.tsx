import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { UsersRound } from 'lucide-react-native';

import { ConnectionFailure } from '@/src/connections/errors';
import { chatRepository, connectionsRepository, safetyRepository } from '@/src/backend/runtime';
import { ChatFailure } from '@/src/chat/errors';
import type { ChatRepository } from '@/src/chat/types';
import type {
  CommunityConnectionEntry,
  CommunityConnectionSnapshot,
  CommunityConnectionsRepository,
} from '@/src/connections/types';
import { createIdempotencyKey } from '@/src/ugc/idempotency';
import { AppShell } from '@/src/components/AppShell';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';
import { Skeleton } from '@/src/components/Skeleton';
import { designTokens } from '@/src/theme/tokens';
import { ReportSheet } from '@/src/components/safety/ReportSheet';
import { BlockConfirmation } from '@/src/components/safety/BlockConfirmation';
import type { SafetyRepository, SafetyTarget } from '@/src/safety/types';

type MukwanosScreenProps = {
  repository?: CommunityConnectionsRepository;
  safety?: SafetyRepository;
  chat?: ChatRepository;
};

type Failure = { message: string; retryable: boolean; scope: 'load' | 'action' };
type PendingAction = { key: string; kind: 'request' | 'accept' | 'reject' };

function failureDetails(error: unknown, scope: Failure['scope']): Failure {
  if (error instanceof ConnectionFailure) {
    return { message: error.message, retryable: error.retryable || error.code === 'BACKEND_UNAVAILABLE', scope };
  }
  return {
    message: scope === 'load'
      ? 'We could not load community connections. Check your connection and try again.'
      : 'That action could not be completed. Check your connection and refresh the list before trying again.',
    retryable: true,
    scope,
  };
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).slice(0, 2);
  return words.map((word) => Array.from(word)[0]?.toLocaleUpperCase() ?? '').join('');
}

function PersonAvatar({ name }: { name: string }) {
  return (
    <View accessible={false} style={styles.avatar}>
      <Text style={styles.avatarText}>{initials(name)}</Text>
    </View>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <Text accessibilityRole="header" style={styles.sectionHeading}>
      {title}
    </Text>
  );
}

function ConnectionRow({
  entry,
  subtitle,
  onReport,
  onBlock,
  children,
}: {
  entry: CommunityConnectionEntry;
  subtitle: string;
  onReport: () => void;
  onBlock: () => void;
  children?: ReactNode;
}) {
  return (
    <View style={styles.personCard}>
      <View style={styles.personMain}>
        <PersonAvatar name={entry.displayName} />
        <View style={styles.personCopy}>
          <Text style={styles.personName}>{entry.displayName}</Text>
          <Text style={styles.personSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <View style={styles.safetyActions}>
        <Button accessibilityLabel={`Report ${entry.displayName}`} onPress={onReport} variant="ghost" style={styles.safetyActionButton}>Report</Button>
        <Button accessibilityLabel={`Block ${entry.displayName}`} onPress={onBlock} variant="ghost" style={styles.safetyActionButton}>Block</Button>
      </View>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

function CandidateRow({
  candidate,
  busy,
  onRequest,
  onReport,
  onBlock,
}: {
  candidate: CommunityConnectionSnapshot['candidates'][number];
  busy: boolean;
  onRequest: () => void;
  onReport: () => void;
  onBlock: () => void;
}) {
  return (
    <View style={styles.personCard}>
      <View style={styles.personMain}>
        <PersonAvatar name={candidate.displayName} />
        <View style={styles.personCopy}>
          <Text style={styles.personName}>{candidate.displayName}</Text>
          <Text style={styles.personSubtitle}>Community member</Text>
        </View>
      </View>
      <View style={styles.safetyActions}>
        <Button accessibilityLabel={`Report ${candidate.displayName}`} onPress={onReport} variant="ghost" style={styles.safetyActionButton}>Report</Button>
        <Button accessibilityLabel={`Block ${candidate.displayName}`} onPress={onBlock} variant="ghost" style={styles.safetyActionButton}>Block</Button>
      </View>
      <View style={styles.actions}>
        <Button
          accessibilityLabel={`Send community request to ${candidate.displayName}`}
          loading={busy}
          onPress={onRequest}
          variant="secondary"
          style={styles.actionButton}
        >
          Send request
        </Button>
      </View>
    </View>
  );
}

export function MukwanosScreen({ repository = connectionsRepository, safety = safetyRepository, chat = chatRepository }: MukwanosScreenProps) {
  const router = useRouter();
  const [openingChatUserId, setOpeningChatUserId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<CommunityConnectionSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<SafetyTarget | null>(null);
  const [blockTarget, setBlockTarget] = useState<{ target: SafetyTarget; displayName: string } | null>(null);
  const requestSequence = useRef(0);
  const retryKeys = useRef(new Map<string, string>());
  const isMounted = useRef(true);

  const loadConnections = useCallback(async (showLoading = true) => {
    const request = ++requestSequence.current;
    if (showLoading) setIsLoading(true);
    setFailure(null);
    try {
      const loaded = await repository.getConnections();
      if (isMounted.current && requestSequence.current === request) {
        setSnapshot(loaded);
      }
    } catch (error) {
      if (isMounted.current && requestSequence.current === request) {
        setFailure(failureDetails(error, 'load'));
      }
    } finally {
      if (isMounted.current && requestSequence.current === request) {
        setIsLoading(false);
      }
    }
  }, [repository]);

  useEffect(() => {
    isMounted.current = true;
    retryKeys.current.clear();
    const timer = setTimeout(() => void loadConnections(), 0);
    return () => {
      clearTimeout(timer);
      isMounted.current = false;
      requestSequence.current += 1;
    };
  }, [loadConnections]);

  const openChat = useCallback(async (peerUserId: string) => {
    setOpeningChatUserId(peerUserId);
    setFailure(null);
    try {
      const conversationId = await chat.openConversation(peerUserId);
      if (!isMounted.current) return;
      router.push({ pathname: '/chats', params: { conversationId } });
    } catch (error) {
      if (!isMounted.current) return;
      setFailure({
        message: error instanceof ChatFailure ? error.message : 'Messages could not be opened. Try again.',
        retryable: error instanceof ChatFailure ? error.retryable : true,
        scope: 'action',
      });
    } finally {
      if (isMounted.current) setOpeningChatUserId(null);
    }
  }, [chat, router]);

  const performAction = useCallback(async (action: PendingAction) => {
    if (pendingAction) return;
    setPendingAction(action);
    setFailure(null);
    setFeedback(null);
    const actionKey = `${action.kind}:${action.key}`;
    const idempotencyKey = retryKeys.current.get(actionKey) ?? createIdempotencyKey();
    retryKeys.current.set(actionKey, idempotencyKey);
    try {
      let result;
      if (action.kind === 'request') {
        result = await repository.requestConnection({
          targetUserId: action.key,
          idempotencyKey,
        });
      } else if (action.kind === 'accept') {
        result = await repository.acceptRequest({
          requestId: action.key,
          idempotencyKey,
        });
      } else {
        result = await repository.rejectRequest({
          requestId: action.key,
          idempotencyKey,
        });
      }

      retryKeys.current.delete(actionKey);
      if (isMounted.current) {
        setFeedback(action.kind === 'request'
          ? result.idempotent ? 'A request is already pending with this person.' : 'Community request sent.'
          : action.kind === 'accept'
            ? result.idempotent ? 'This community request was already accepted.' : 'Community request accepted.'
            : result.idempotent ? 'This community request was already declined.' : 'Community request declined.');
      }
      await loadConnections(false);
    } catch (error) {
      if (isMounted.current) setFailure(failureDetails(error, 'action'));
    } finally {
      if (isMounted.current) setPendingAction(null);
    }
  }, [loadConnections, pendingAction, repository]);

  const accepted = snapshot?.accepted ?? [];
  const incoming = snapshot?.incoming ?? [];
  const outgoing = snapshot?.outgoing ?? [];
  const candidates = snapshot?.candidates ?? [];

  type Row =
    | { kind: 'heading'; key: string; title: string }
    | { kind: 'empty'; key: string; title: string; message: string }
    | { kind: 'accepted' | 'incoming' | 'outgoing'; key: string; entry: CommunityConnectionEntry }
    | { kind: 'candidate'; key: string; candidate: CommunityConnectionSnapshot['candidates'][number] };
  const rows: Row[] = [];
  if ((!isLoading && !failure) || snapshot !== null) {
    rows.push({ kind: 'heading', key: 'accepted-heading', title: 'Your Mukwanos' });
    if (!accepted.length) rows.push({ kind: 'empty', key: 'accepted-empty', title: 'No Mukwanos yet', message: 'When a community connection request is accepted, that person will appear here.' });
    for (const entry of accepted) rows.push({ kind: 'accepted', key: `accepted-${entry.requestId}`, entry });
    if (incoming.length) rows.push({ kind: 'heading', key: 'incoming-heading', title: 'Requests to you' });
    for (const entry of incoming) rows.push({ kind: 'incoming', key: `incoming-${entry.requestId}`, entry });
    if (outgoing.length) rows.push({ kind: 'heading', key: 'outgoing-heading', title: 'Sent requests' });
    for (const entry of outgoing) rows.push({ kind: 'outgoing', key: `outgoing-${entry.requestId}`, entry });
    rows.push({ kind: 'heading', key: 'candidates-heading', title: 'People you can connect with' });
    if (!candidates.length) rows.push({ kind: 'empty', key: 'candidates-empty', title: 'No people to connect with yet', message: 'Eligible campus community members will appear here when they are available.' });
    for (const candidate of candidates) rows.push({ kind: 'candidate', key: `candidate-${candidate.userId}`, candidate });
  }

  return (
    <AppShell title="Mukwanos" subtitle="Community connections">
      <FlatList
        contentContainerStyle={styles.content}
        data={rows}
        keyExtractor={(item) => item.key}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        testID="mukwanos-list"
        ListHeaderComponent={<View style={styles.section}>
          <View style={styles.introCard}>
            <View accessible={false} style={styles.introIcon}>
              <UsersRound color={designTokens.verified.colors.primary} size={24} strokeWidth={2} />
            </View>
            <View style={styles.introCopy}>
              <Text style={styles.introTitle}>Build your campus community</Text>
              <Text style={styles.introMessage}>
                Mukwanos are people who have accepted a community connection request with you.
              </Text>
            </View>
          </View>

          {failure ? (
            <View accessibilityLiveRegion="polite" style={styles.errorCard}>
              <Text accessibilityRole="alert" style={styles.errorTitle}>
                {failure.scope === 'action' ? 'Request not completed' : 'Connections could not be loaded'}
              </Text>
              <Text style={styles.errorMessage}>{failure.message}</Text>
              {failure.scope === 'load' && failure.retryable ? (
                <Button onPress={() => void loadConnections()} variant="secondary" style={styles.retryButton}>
                  Retry connections
                </Button>
              ) : null}
            </View>
          ) : null}

          {feedback ? <Text accessibilityLiveRegion="polite" style={styles.feedback}>{feedback}</Text> : null}

          {isLoading && snapshot === null ? (
            <View style={styles.loadingState}>
              <Skeleton accessibilityLabel="Loading Mukwanos" height={72} />
              <Skeleton accessibilityLabel="Loading community requests" height={72} />
            </View>
          ) : null}

        </View>}
        renderItem={({ item }) => {
          if (item.kind === 'heading') return <SectionHeading title={item.title} />;
          if (item.kind === 'empty') return <View style={styles.emptyCard}><EmptyState title={item.title} message={item.message} /></View>;
          if (item.kind === 'candidate') {
            const candidate = item.candidate;
            return <CandidateRow
              candidate={candidate}
              busy={pendingAction?.key === candidate.userId && pendingAction.kind === 'request'}
              onBlock={() => setBlockTarget({ target: { type: 'profile', id: candidate.userId, label: candidate.displayName }, displayName: candidate.displayName })}
              onReport={() => setReportTarget({ type: 'profile', id: candidate.userId, label: candidate.displayName })}
              onRequest={() => void performAction({ key: candidate.userId, kind: 'request' })}
            />;
          }
          const entry = item.entry;
          return <ConnectionRow
            entry={entry}
            onBlock={() => setBlockTarget({ target: { type: 'profile', id: entry.userId, label: entry.displayName }, displayName: entry.displayName })}
            onReport={() => setReportTarget({ type: 'profile', id: entry.userId, label: entry.displayName })}
            subtitle={item.kind === 'accepted' ? 'Accepted community connection' : item.kind === 'incoming' ? 'Wants to connect as a community member' : 'Request sent · Waiting for a response'}
          >
            {item.kind === 'accepted' && chat.mode === 'supabase' ? <View style={styles.inlineActions}>
              <Button
                accessibilityLabel={`Message ${entry.displayName}`}
                loading={openingChatUserId === entry.userId}
                onPress={() => void openChat(entry.userId)}
                style={styles.inlineButton}
                variant="secondary"
              >
                Message
              </Button>
            </View> : null}
            {item.kind === 'incoming' ? <View style={styles.inlineActions}>
              <Button accessibilityLabel={`Accept community request from ${entry.displayName}`} loading={pendingAction?.key === entry.requestId && pendingAction.kind === 'accept'} onPress={() => void performAction({ key: entry.requestId, kind: 'accept' })} style={styles.inlineButton}>Accept</Button>
              <Button accessibilityLabel={`Decline community request from ${entry.displayName}`} loading={pendingAction?.key === entry.requestId && pendingAction.kind === 'reject'} onPress={() => void performAction({ key: entry.requestId, kind: 'reject' })} variant="ghost" style={styles.inlineButton}>Decline</Button>
            </View> : null}
          </ConnectionRow>;
        }}
        ListFooterComponent={rows.length ? <Text style={styles.safetyNote}>
          Requests are limited to eligible, visible people at your campus. Blocks apply in both directions. Chats are not part of this screen.
        </Text> : undefined}
      />
      <ReportSheet
        onClose={() => setReportTarget(null)}
        onSubmitted={(blocked) => {
          if (blocked) void loadConnections(false);
        }}
        repository={safety}
        target={reportTarget}
        visible={reportTarget !== null}
      />
      <BlockConfirmation
        displayName={blockTarget?.displayName}
        onBlocked={() => void loadConnections(false)}
        onCancel={() => setBlockTarget(null)}
        repository={safety}
        target={blockTarget?.target ?? null}
        visible={blockTarget !== null}
      />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: designTokens.spacing.lg,
    paddingBottom: designTokens.spacing.xxxl,
  },
  introCard: {
    alignItems: 'flex-start',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
  },
  introIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderRadius: designTokens.radii.control,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  introCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  introTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 16,
    fontWeight: '700',
  },
  introMessage: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
  section: {
    gap: designTokens.spacing.sm,
  },
  sectionHeading: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: designTokens.spacing.xxs,
  },
  personCard: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.provisional.colors.border,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.md,
  },
  personMain: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 48,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.large,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  avatarText: {
    color: designTokens.verified.colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  personCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  personName: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 15,
    fontWeight: '700',
  },
  personSubtitle: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 18,
  },
  safetyActions: {
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    width: '100%',
  },
  safetyActionButton: {
    flex: 1,
    minHeight: designTokens.dimensions.minimumTouchTarget,
    width: undefined,
  },
  actions: {
    alignItems: 'flex-end',
  },
  actionButton: {
    minHeight: designTokens.dimensions.minimumTouchTarget,
    width: 'auto',
  },
  inlineActions: {
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    width: '100%',
  },
  inlineButton: {
    flex: 1,
    minHeight: designTokens.dimensions.minimumTouchTarget,
    width: undefined,
  },
  emptyCard: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.provisional.colors.border,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    minHeight: 150,
    overflow: 'hidden',
    paddingVertical: designTokens.spacing.xs,
  },
  loadingState: {
    gap: designTokens.spacing.md,
  },
  errorCard: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.md,
  },
  errorTitle: {
    color: designTokens.provisional.colors.foreground,
    fontWeight: '700',
  },
  errorMessage: {
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 19,
  },
  retryButton: {
    marginTop: designTokens.spacing.xs,
  },
  feedback: {
    color: designTokens.provisional.colors.foreground,
    fontWeight: '600',
    paddingHorizontal: designTokens.spacing.xs,
  },
  safetyNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
  },
});
