import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { DEMO_CAMPUSES, DEMO_INTERESTS } from '@/src/backend/demoData';
import { onboardingRepository } from '@/src/onboarding/runtime';
import type { OnboardingRepository } from '@/src/onboarding/types';
import { appDataStorage, type KeyValueStorage } from '@/src/auth/storage';
import { AppShell } from '@/src/components/AppShell';
import { Button } from '@/src/components/Button';
import { DailyQuestionCard } from '@/src/components/feed/DailyQuestionCard';
import { FeedList } from '@/src/components/feed/FeedList';
import { FeedPostCard } from '@/src/components/feed/FeedPostCard';
import { PostComposerSheet } from '@/src/components/feed/PostComposerSheet';
import {
  createEmptyPostComposerDraft,
  parsePostComposerDraft,
  validatePostComposerDraft,
  type FeedFailure,
  type PostComposerDraft,
  type ReactionViewState,
  type VoteViewState,
} from '@/src/components/feed/types';
import type { BackendMode } from '@/src/backend/types';
import type { UgcAuthorSubmission, UgcRepository, CampusFeedItem } from '@/src/ugc/types';
import { UgcFailure } from '@/src/ugc/errors';
import { createIdempotencyKey } from '@/src/ugc/idempotency';
import { getUgcComposerDraftKey } from '@/src/ugc/draftStorage';
import { backendRepository, safetyRepository, ugcRepository } from '@/src/backend/runtime';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { designTokens } from '@/src/theme/tokens';
import { ReportSheet } from '@/src/components/safety/ReportSheet';
import type { SafetyRepository, SafetyTarget } from '@/src/safety/types';

export { getUgcComposerDraftKey, UGC_COMPOSER_DRAFT_KEY_PREFIX } from '@/src/ugc/draftStorage';

const FEED_PAGE_SIZE = 20;

type FeedState = {
  repository: UgcRepository;
  items: CampusFeedItem[];
  nextCursor: string | null;
  hasLoaded: boolean;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  failure: FeedFailure | null;
};

type SubmitFailure = { message: string; retryable: boolean };
type ContentFilter = 'all' | 'polls';

type FeedScreenProps = {
  userId: string;
  repository?: UgcRepository;
  backendMode?: BackendMode;
  onboarding?: OnboardingRepository;
  storage?: KeyValueStorage;
  safety?: SafetyRepository;
};

function initialFeedState(repository: UgcRepository): FeedState {
  return {
    repository,
    items: [],
    nextCursor: null,
    hasLoaded: false,
    isRefreshing: false,
    isLoadingMore: false,
    failure: null,
  };
}

function describeFailure(error: unknown, scope: FeedFailure['scope'], fallback: string): FeedFailure {
  if (error instanceof UgcFailure) {
    return {
      message: error.message,
      retryable: error.retryable,
      offline: error.code === 'BACKEND_UNAVAILABLE',
      scope,
    };
  }
  return { message: fallback, retryable: true, offline: true, scope };
}

function requireApprovedPage(page: { items: CampusFeedItem[]; nextCursor: string | null }): CampusFeedItem[] {
  const approvedItems = page.items.filter((item) => item.moderationState === 'approved');
  if (approvedItems.length !== page.items.length) {
    throw new UgcFailure('INVALID_DATA', 'Unapproved content was hidden. Refresh the feed to try again.');
  }
  return appendUnique([], approvedItems);
}

function appendUnique(existing: CampusFeedItem[], incoming: CampusFeedItem[]): CampusFeedItem[] {
  const ids = new Set(existing.map((item) => item.id));
  const additions: CampusFeedItem[] = [];
  for (const item of incoming) {
    if (!ids.has(item.id)) {
      ids.add(item.id);
      additions.push(item);
    }
  }
  return [...existing, ...additions];
}

function getCampusLabel(slug: string | null): string | null {
  if (!slug) return null;
  return DEMO_CAMPUSES.find((campus) => campus.slug === slug)?.label ?? null;
}

function statusCopy(state: UgcAuthorSubmission['moderationState']): { title: string; message: string; tone: 'pending' | 'approved' | 'rejected' } {
  if (state === 'approved') {
    return {
      title: 'Your post was approved',
      message: 'Refresh your campus feed to check whether it is visible.',
      tone: 'approved',
    };
  }
  if (state === 'rejected') {
    return {
      title: 'Your post was not approved',
      message: 'It is not shown in the public feed.',
      tone: 'rejected',
    };
  }
  if (state === 'removed') {
    return {
      title: 'Your post is no longer visible',
      message: 'It is not shown in the public feed.',
      tone: 'rejected',
    };
  }
  return {
    title: 'Your post is pending review',
    message: 'It is private and will not appear in the public feed unless approved.',
    tone: 'pending',
  };
}

function FeedFilterChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.filterChip, selected && styles.filterChipSelected, pressed && styles.pressed]}
    >
      <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

function CampusFilter({ label, onPress }: { label: string | null; onPress: () => void }) {
  const campusName = label ?? 'Your campus';
  return (
    <Pressable
      accessibilityHint="The campus is set by your account. The feed does not show posts from other campuses."
      accessibilityLabel={`Campus filter: ${campusName}`}
      accessibilityRole="button"
      accessibilityState={{ selected: true }}
      onPress={onPress}
      style={({ pressed }) => [styles.campusFilter, pressed && styles.pressed]}
    >
      <View accessible={false} style={styles.campusPin}>
        <Text style={styles.campusPinText}>⌖</Text>
      </View>
      <View style={styles.campusFilterCopy}>
        <Text style={styles.campusFilterEyebrow}>CAMPUS FEED</Text>
        <Text style={styles.campusFilterName}>{campusName}</Text>
      </View>
      <Text accessibilityElementsHidden style={styles.campusFilterChevron}>›</Text>
    </Pressable>
  );
}

function MediaGateNotice() {
  return (
    <View
      accessibilityLabel="Stories, photos, video and music are paused until moderation is operational"
      accessible
      style={styles.mediaGate}
      testID="media-gate-notice"
    >
      <View accessible={false} style={styles.mediaGateIcon}>
        <Text style={styles.mediaGateIconText}>Ⅱ</Text>
      </View>
      <View style={styles.mediaGateCopy}>
        <Text style={styles.mediaGateTitle}>Stories and media are paused</Text>
        <Text style={styles.mediaGateText}>Text posts and polls are available. Images, video, music and stories are not.</Text>
      </View>
    </View>
  );
}

function AuthorSubmissionNotice({ result, onCheck }: { result: UgcAuthorSubmission; onCheck: () => void }) {
  const copy = statusCopy(result.moderationState);
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.statusCard, styles[`statusCard_${copy.tone}`]]}
      testID="author-submission-status"
    >
      <Text accessibilityLabel={`${copy.title}. ${copy.message}`} accessibilityRole="alert" style={styles.statusTitle}>
        {copy.title}
      </Text>
      <Text style={styles.statusMessage}>{copy.message}</Text>
      <Button onPress={onCheck} variant="ghost" style={styles.statusCheckButton}>
        Check status
      </Button>
    </View>
  );
}

function DraftFailureNotice({ failure, onResume }: { failure: SubmitFailure; onResume: () => void }) {
  return (
    <View accessibilityLiveRegion="assertive" style={styles.failedDraftCard} testID="failed-draft-notice">
      <Text accessibilityRole="alert" style={styles.failedDraftTitle}>Your post was not sent</Text>
      <Text style={styles.failedDraftMessage}>{failure.message}</Text>
      <Text style={styles.failedDraftNote}>Your draft is still here. You can safely retry the same submission.</Text>
      <Button onPress={onResume} variant="secondary">Resume draft</Button>
    </View>
  );
}

function FeedInfoModal({
  title,
  message,
  visible,
  onClose,
  testID,
}: {
  title: string;
  message: string;
  visible: boolean;
  onClose: () => void;
  testID: string;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <Modal animationType={reduceMotion ? 'none' : 'fade'} onRequestClose={onClose} transparent visible={visible}>
      <View style={styles.modalBackdrop}>
        <View accessibilityViewIsModal style={styles.infoDialog} testID={testID}>
          <Text accessibilityRole="header" style={styles.infoTitle}>{title}</Text>
          <Text style={styles.infoMessage}>{message}</Text>
          <Button onPress={onClose} variant="secondary">Close</Button>
        </View>
      </View>
    </Modal>
  );
}

export function FeedScreen({
  userId,
  repository = ugcRepository,
  backendMode = backendRepository.mode,
  onboarding = onboardingRepository,
  storage = appDataStorage,
  safety = safetyRepository,
}: FeedScreenProps) {
  const [feedState, setFeedState] = useState<FeedState>(() => initialFeedState(repository));
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [contentFilter, setContentFilter] = useState<ContentFilter>('all');
  const [campusLabel, setCampusLabel] = useState<string | null>(null);
  const [composerVisible, setComposerVisible] = useState(false);
  const [composerDraft, setComposerDraft] = useState<PostComposerDraft>(createEmptyPostComposerDraft);
  const [composerDraftLoaded, setComposerDraftLoaded] = useState(false);
  const [draftStorageWarning, setDraftStorageWarning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFailure, setSubmitFailure] = useState<SubmitFailure | null>(null);
  const [lastSubmission, setLastSubmission] = useState<UgcAuthorSubmission | null>(null);
  const [submissionStatusUnavailable, setSubmissionStatusUnavailable] = useState(false);
  const [submissionStatusAttempt, setSubmissionStatusAttempt] = useState(0);
  const [reactions, setReactions] = useState<Record<string, ReactionViewState>>({});
  const [votes, setVotes] = useState<Record<string, VoteViewState>>({});
  const [reportTarget, setReportTarget] = useState<SafetyTarget | null>(null);
  const [campusInfoVisible, setCampusInfoVisible] = useState(false);
  const feedRequestSequence = useRef(0);
  const paginationRequestCursor = useRef<string | null>(null);
  const isMounted = useRef(true);
  const submitInFlight = useRef(false);
  const actionInFlight = useRef(new Set<string>());
  const composerDraftRef = useRef(composerDraft);
  const draftWriteQueue = useRef<Promise<void>>(Promise.resolve());
  const feed = feedState.repository === repository ? feedState : initialFeedState(repository);
  const isInitialLoading = !feed.hasLoaded && !feed.failure;
  const visibleItems = useMemo(
    () => contentFilter === 'polls' ? feed.items.filter((item) => item.kind === 'poll') : feed.items,
    [contentFilter, feed.items],
  );
  const composerDraftStorageKey = getUgcComposerDraftKey(userId);

  const writeDraft = useCallback((draft: PostComposerDraft) => {
    if (!composerDraftStorageKey) return Promise.resolve();
    const operation = draftWriteQueue.current
      .catch(() => undefined)
      .then(() => storage.setItem(composerDraftStorageKey, JSON.stringify(draft)));
    draftWriteQueue.current = operation;
    return operation;
  }, [composerDraftStorageKey, storage]);

  const removeSavedDraft = useCallback(() => {
    if (!composerDraftStorageKey) return Promise.resolve();
    const operation = draftWriteQueue.current
      .catch(() => undefined)
      .then(() => storage.removeItem(composerDraftStorageKey));
    draftWriteQueue.current = operation;
    return operation;
  }, [composerDraftStorageKey, storage]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      feedRequestSequence.current += 1;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!userId) {
      setCampusLabel(null);
      return () => { active = false; };
    }
    void onboarding.getState(userId)
      .then((state) => {
        if (active) setCampusLabel(getCampusLabel(state.campusSlug));
      })
      .catch(() => {
        if (active) setCampusLabel(null);
      });
    return () => { active = false; };
  }, [onboarding, userId]);

  useEffect(() => {
    setLastSubmission(null);
    setSubmissionStatusUnavailable(false);
    setSubmitFailure(null);
    setReactions({});
    setVotes({});
  }, [repository, userId]);

  useEffect(() => {
    let active = true;
    void repository.getMySubmissions()
      .then((submissions) => {
        if (!active) return;
        setSubmissionStatusUnavailable(false);
        if (submissions[0]) {
          setLastSubmission((current) => submissionStatusAttempt > 0 ? submissions[0]! : current ?? submissions[0] ?? null);
        }
      })
      .catch(() => {
        if (active) setSubmissionStatusUnavailable(true);
      });
    return () => { active = false; };
  }, [repository, submissionStatusAttempt]);

  useEffect(() => {
    let active = true;
    const emptyDraft = createEmptyPostComposerDraft();
    composerDraftRef.current = emptyDraft;
    setComposerDraft(emptyDraft);
    setComposerDraftLoaded(false);
    if (!composerDraftStorageKey) {
      setComposerDraftLoaded(true);
      return () => { active = false; };
    }

    void storage.getItem(composerDraftStorageKey)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          try {
            const parsed = parsePostComposerDraft(JSON.parse(raw) as unknown);
            if (parsed) {
              composerDraftRef.current = parsed;
              setComposerDraft(parsed);
            } else {
              void storage.removeItem(composerDraftStorageKey).catch(() => undefined);
            }
          } catch {
            void storage.removeItem(composerDraftStorageKey).catch(() => undefined);
          }
        }
      })
      .catch(() => {
        if (active) setDraftStorageWarning(true);
      })
      .finally(() => {
        if (active) setComposerDraftLoaded(true);
      });
    return () => { active = false; };
  }, [composerDraftStorageKey, storage]);

  useEffect(() => {
    if (!composerDraftLoaded) return undefined;
    const timeout = setTimeout(() => {
      void writeDraft(composerDraft).catch(() => setDraftStorageWarning(true));
    }, 300);
    return () => clearTimeout(timeout);
  }, [composerDraft, composerDraftLoaded, writeDraft]);

  useEffect(() => {
    let active = true;
    const requestId = ++feedRequestSequence.current;
    setFeedState({ ...initialFeedState(repository), repository });

    void repository.getCampusFeed(null, FEED_PAGE_SIZE)
      .then((page) => {
        const safeItems = requireApprovedPage(page);
        if (!active || feedRequestSequence.current !== requestId) return;
        setFeedState({
          repository,
          items: safeItems,
          nextCursor: page.nextCursor,
          hasLoaded: true,
          isRefreshing: false,
          isLoadingMore: false,
          failure: null,
        });
      })
      .catch((error: unknown) => {
        if (!active || feedRequestSequence.current !== requestId) return;
        setFeedState({
          repository,
          items: [],
          nextCursor: null,
          hasLoaded: true,
          isRefreshing: false,
          isLoadingMore: false,
          failure: describeFailure(error, 'feed', 'We could not load approved campus posts. Check your connection and try again.'),
        });
      });

    return () => {
      active = false;
      if (feedRequestSequence.current === requestId) feedRequestSequence.current += 1;
    };
  }, [repository, loadAttempt]);

  const refreshFeed = useCallback(async () => {
    if (feed.repository !== repository || feed.isRefreshing) return;
    const requestId = ++feedRequestSequence.current;
    setFeedState((current) => current.repository === repository
      ? { ...current, failure: null, isRefreshing: true }
      : current);
    try {
      const page = await repository.getCampusFeed(null, FEED_PAGE_SIZE);
      const safeItems = requireApprovedPage(page);
      if (!isMounted.current || feedRequestSequence.current !== requestId) return;
      setFeedState({
        repository,
        items: safeItems,
        nextCursor: page.nextCursor,
        hasLoaded: true,
        isRefreshing: false,
        isLoadingMore: false,
        failure: null,
      });
    } catch (error) {
      if (!isMounted.current || feedRequestSequence.current !== requestId) return;
      setFeedState((current) => current.repository === repository
        ? {
          ...current,
          hasLoaded: true,
          isRefreshing: false,
          isLoadingMore: false,
          failure: describeFailure(error, 'feed', 'We could not refresh approved campus posts. Try again shortly.'),
        }
        : current);
    }
  }, [feed.isRefreshing, feed.repository, repository]);

  const loadMore = useCallback(async () => {
    if (
      feed.repository !== repository
      || !feed.nextCursor
      || feed.isLoadingMore
      || paginationRequestCursor.current === feed.nextCursor
    ) return;
    const cursor = feed.nextCursor;
    const requestId = feedRequestSequence.current;
    paginationRequestCursor.current = cursor;
    setFeedState((current) => current.repository === repository
      ? { ...current, failure: null, isLoadingMore: true }
      : current);
    try {
      const page = await repository.getCampusFeed(cursor, FEED_PAGE_SIZE);
      const safeItems = requireApprovedPage(page);
      if (!isMounted.current || feedRequestSequence.current !== requestId) return;
      if (page.nextCursor === cursor) {
        setFeedState((current) => current.repository === repository
          ? {
            ...current,
            nextCursor: null,
            isLoadingMore: false,
            failure: {
              message: 'The next page did not advance. Refresh the feed to try again.',
              retryable: true,
              offline: false,
              scope: 'feed',
            },
          }
          : current);
        return;
      }
      setFeedState((current) => current.repository === repository
        ? {
          ...current,
          items: appendUnique(current.items, safeItems),
          nextCursor: page.nextCursor,
          isLoadingMore: false,
          failure: null,
        }
        : current);
    } catch (error) {
      if (!isMounted.current || feedRequestSequence.current !== requestId) return;
      setFeedState((current) => current.repository === repository
        ? {
          ...current,
          isLoadingMore: false,
          failure: describeFailure(error, 'page', 'More approved posts could not be loaded. Try again shortly.'),
        }
        : current);
    } finally {
      if (paginationRequestCursor.current === cursor) paginationRequestCursor.current = null;
    }
  }, [feed.isLoadingMore, feed.nextCursor, feed.repository, repository]);

  const retryFeed = useCallback(() => {
    if (feed.failure?.scope === 'page' && feed.nextCursor) {
      void loadMore();
      return;
    }
    if (feed.items.length > 0) {
      void refreshFeed();
    } else {
      setLoadAttempt((attempt) => attempt + 1);
    }
  }, [feed.failure?.scope, feed.items.length, feed.nextCursor, loadMore, refreshFeed]);

  const updateDraft = useCallback((nextDraft: PostComposerDraft) => {
    const current = composerDraftRef.current;
    const requestChanged = current.kind !== nextDraft.kind
      || current.body !== nextDraft.body
      || JSON.stringify(current.options) !== JSON.stringify(nextDraft.options);
    const normalized = {
      ...nextDraft,
      idempotencyKey: requestChanged ? null : current.idempotencyKey,
    };
    composerDraftRef.current = normalized;
    setComposerDraft(normalized);
    if (requestChanged) setSubmitFailure(null);
  }, []);

  const handleSubmit = useCallback(async () => {
    const currentDraft = composerDraftRef.current;
    const kind = currentDraft.kind;
    if (submitInFlight.current || !kind || validatePostComposerDraft(currentDraft)) return;
    submitInFlight.current = true;
    const idempotencyKey = currentDraft.idempotencyKey ?? createIdempotencyKey();
    const preparedDraft = { ...currentDraft, kind, idempotencyKey };
    composerDraftRef.current = preparedDraft;
    setComposerDraft(preparedDraft);
    setSubmitFailure(null);
    setIsSubmitting(true);

    try {
      await writeDraft(preparedDraft);
    } catch {
      setDraftStorageWarning(true);
    }

    try {
      const result = preparedDraft.kind === 'text'
        ? await repository.createPost({ body: preparedDraft.body, idempotencyKey })
        : await repository.createPoll({ prompt: preparedDraft.body, options: preparedDraft.options, idempotencyKey });
      if (!isMounted.current) return;
      setLastSubmission({
        id: result.postId,
        kind: preparedDraft.kind,
        body: preparedDraft.body.trim(),
        createdAt: result.createdAt,
        moderationState: result.moderationState,
      });
      setSubmissionStatusUnavailable(false);
      setSubmitFailure(null);
      setComposerVisible(false);
      const emptyDraft = createEmptyPostComposerDraft();
      composerDraftRef.current = emptyDraft;
      setComposerDraft(emptyDraft);
      await removeSavedDraft().catch(() => setDraftStorageWarning(true));
      if (result.moderationState === 'approved') {
        void refreshFeed();
      }
    } catch (error) {
      if (!isMounted.current) return;
      const failure = describeFailure(error, 'feed', 'Your post could not be sent. Your draft has been kept for a safe retry.');
      setSubmitFailure({ message: failure.message, retryable: failure.retryable });
    } finally {
      submitInFlight.current = false;
      if (isMounted.current) setIsSubmitting(false);
    }
  }, [removeSavedDraft, refreshFeed, repository, writeDraft]);

  const handleReaction = useCallback(async (postId: string) => {
    const actionKey = `reaction:${postId}`;
    if (actionInFlight.current.has(actionKey)) return;
    const current = reactions[postId];
    if (current?.status === 'saved' || current?.status === 'sending') return;
    const idempotencyKey = current?.idempotencyKey ?? createIdempotencyKey();
    actionInFlight.current.add(actionKey);
    setReactions((items) => ({
      ...items,
      [postId]: { idempotencyKey, status: 'sending' },
    }));
    try {
      await repository.reactToPost({ postId, reactionType: 'support', idempotencyKey });
      if (isMounted.current) {
        setReactions((items) => ({
          ...items,
          [postId]: { idempotencyKey, status: 'saved' },
        }));
      }
    } catch (error) {
      if (!isMounted.current) return;
      if (error instanceof UgcFailure && error.code === 'CONFLICT') {
        setReactions((items) => ({
          ...items,
          [postId]: {
            idempotencyKey,
            status: 'saved',
            message: 'A support reaction was already recorded for this post.',
          },
        }));
      } else {
        const failure = describeFailure(error, 'feed', 'Your reaction could not be saved. You can retry safely.');
        setReactions((items) => ({
          ...items,
          [postId]: { idempotencyKey, status: 'failed', message: failure.message },
        }));
      }
    } finally {
      actionInFlight.current.delete(actionKey);
    }
  }, [reactions, repository]);

  const handleVote = useCallback(async (postId: string, optionId: string) => {
    const actionKey = `vote:${postId}`;
    if (actionInFlight.current.has(actionKey)) return;
    const current = votes[postId];
    if (current?.status === 'saved' || current?.status === 'sending' || current?.status === 'locked') return;
    if (current && current.optionId !== optionId) return;
    const idempotencyKey = current?.idempotencyKey ?? createIdempotencyKey();
    actionInFlight.current.add(actionKey);
    setVotes((items) => ({
      ...items,
      [postId]: { optionId, idempotencyKey, status: 'sending' },
    }));
    try {
      await repository.voteInPoll({ postId, optionId, idempotencyKey });
      if (isMounted.current) {
        setVotes((items) => ({
          ...items,
          [postId]: { optionId, idempotencyKey, status: 'saved' },
        }));
      }
    } catch (error) {
      if (!isMounted.current) return;
      if (error instanceof UgcFailure && error.code === 'CONFLICT') {
        setVotes((items) => ({
          ...items,
          [postId]: {
            optionId,
            idempotencyKey,
            status: 'locked',
            message: 'A vote may already be recorded. Poll votes cannot be changed.',
          },
        }));
      } else {
        const failure = describeFailure(error, 'feed', 'Your vote could not be saved. You can retry the same option safely.');
        setVotes((items) => ({
          ...items,
          [postId]: { optionId, idempotencyKey, status: 'failed', message: failure.message },
        }));
      }
    } finally {
      actionInFlight.current.delete(actionKey);
    }
  }, [repository, votes]);

  const startComposer = () => {
    if (!composerDraftLoaded || isSubmitting) return;
    setComposerVisible(true);
  };

  const handleReport = (post: CampusFeedItem) => setReportTarget({ type: 'post', id: post.id, label: 'this campus post' });
  const campusInfoMessage = campusLabel
    ? `Your feed is limited to approved content from ${campusLabel}. The campus is set by your account and cannot be switched to another campus here.`
    : 'Your feed is limited to approved content from the campus on your account. Cross-campus posts are not shown.';

  const header = (
    <View style={styles.feedHeader}>
      <View style={styles.introRow}>
        <View style={styles.introCopy}>
          <Text accessibilityRole="header" style={styles.introTitle}>Your campus, your feed</Text>
          <Text style={styles.introSubtitle}>Approved text posts and polls, with replies kept off for now.</Text>
        </View>
        <View accessible={false} style={styles.introSpark}>
          <Text style={styles.introSparkText}>✦</Text>
        </View>
      </View>

      <View style={styles.createCard}>
        <View style={styles.createCopy}>
          <Text style={styles.createTitle}>Share a thought</Text>
          <Text style={styles.createSubtitle}>Text and polls only. New posts stay private while pending.</Text>
        </View>
        <Button
          accessibilityLabel="Create a text post or poll"
          disabled={!composerDraftLoaded}
          onPress={startComposer}
          variant="primary"
          style={styles.createButton}
        >
          Create
        </Button>
      </View>

      <MediaGateNotice />

      {lastSubmission ? (
        <AuthorSubmissionNotice
          onCheck={() => setSubmissionStatusAttempt((attempt) => attempt + 1)}
          result={lastSubmission}
        />
      ) : null}
      {submissionStatusUnavailable ? (
        <View accessibilityLiveRegion="polite" style={styles.statusLoadWarning}>
          <Text style={styles.statusLoadWarningText}>Your latest submission status could not be checked.</Text>
          <Button onPress={() => setSubmissionStatusAttempt((attempt) => attempt + 1)} variant="ghost" style={styles.statusRetryButton}>
            Check again
          </Button>
        </View>
      ) : null}
      {!composerVisible && submitFailure ? <DraftFailureNotice failure={submitFailure} onResume={startComposer} /> : null}
      {draftStorageWarning ? (
        <View accessibilityLiveRegion="polite" style={styles.storageWarning}>
          <Text style={styles.storageWarningText}>This device could not save the draft. It will stay available while this screen remains open.</Text>
        </View>
      ) : null}

      <View style={styles.campusHeadingRow}>
        <Text style={styles.sectionEyebrow}>FEED FILTER</Text>
        <Text style={styles.filterNote}>Campus is enforced by your account</Text>
      </View>
      <CampusFilter label={campusLabel} onPress={() => setCampusInfoVisible(true)} />
      <View style={styles.contentFilterSection}>
        <View style={styles.filterHeadingRow}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Browse posts</Text>
          <Text style={styles.filterNote}>No public replies</Text>
        </View>
        <View style={styles.filterRow}>
          <FeedFilterChip label="All posts" selected={contentFilter === 'all'} onPress={() => setContentFilter('all')} />
          <FeedFilterChip label="Polls" selected={contentFilter === 'polls'} onPress={() => setContentFilter('polls')} />
        </View>
      </View>
      <DailyQuestionCard />
    </View>
  );

  return (
    <AppShell title="Home" subtitle="Approved posts from your campus">
      <View style={styles.screenContent}>
        <FeedList
          emptyMessage={contentFilter === 'polls'
            ? 'There are no approved polls to show yet.'
            : 'Only posts approved for your campus appear here. New submissions stay private while pending.'}
          emptyTitle={contentFilter === 'polls' ? 'No polls yet' : 'Nothing in the feed yet'}
          failure={feed.failure}
          hasNextPage={Boolean(feed.nextCursor)}
          header={header}
          isLoading={isInitialLoading}
          isLoadingMore={feed.isLoadingMore}
          isRefreshing={feed.isRefreshing}
          items={visibleItems}
          onLoadMore={() => void loadMore()}
          onRefresh={() => void refreshFeed()}
          onRetry={retryFeed}
          renderPost={(post) => (
            <FeedPostCard
              key={post.id}
              onReact={(postId) => void handleReaction(postId)}
              onReport={handleReport}
              onVote={(postId, optionId) => void handleVote(postId, optionId)}
              post={post}
              reaction={reactions[post.id]}
              vote={votes[post.id]}
            />
          )}
        />
      </View>

      <PostComposerSheet
        campusLabel={campusLabel}
        draft={composerDraft}
        interests={[...DEMO_INTERESTS]}
        isSubmitting={isSubmitting}
        onClose={() => setComposerVisible(false)}
        onDraftChange={updateDraft}
        onSubmit={() => void handleSubmit()}
        submissionError={submitFailure?.message ?? null}
        submissionRetryable={submitFailure?.retryable ?? false}
        visible={composerVisible}
      />
      <ReportSheet
        onClose={() => setReportTarget(null)}
        repository={safety}
        onSubmitted={(blocked) => {
          if (blocked) void refreshFeed();
        }}
        mode={backendMode}
        target={reportTarget}
        visible={reportTarget !== null}
      />
      <FeedInfoModal
        message={campusInfoMessage}
        onClose={() => setCampusInfoVisible(false)}
        testID="campus-filter-info-modal"
        title="Campus filter"
        visible={campusInfoVisible}
      />
    </AppShell>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    flex: 1,
    minHeight: 0,
  },
  feedHeader: {
    gap: designTokens.spacing.lg,
    paddingBottom: designTokens.spacing.xxs,
  },
  introRow: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.card,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    justifyContent: 'space-between',
    padding: designTokens.spacing.lg,
  },
  introCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  introTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.35,
  },
  introSubtitle: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
  introSpark: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.large,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  introSparkText: {
    color: designTokens.verified.colors.primary,
    fontSize: 24,
  },
  createCard: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    justifyContent: 'space-between',
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.md,
  },
  createCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  createTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '700',
  },
  createSubtitle: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    lineHeight: 16,
  },
  createButton: {
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.md,
    width: 'auto',
  },
  mediaGate: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.md,
  },
  mediaGateIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.card,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  mediaGateIconText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 16,
    fontWeight: '800',
  },
  mediaGateCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  mediaGateTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '700',
  },
  mediaGateText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    lineHeight: 16,
  },
  statusCard: {
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.md,
  },
  statusCard_pending: {
    backgroundColor: designTokens.colors.warningSurface,
    borderColor: designTokens.colors.warningBorder,
  },
  statusCard_approved: {
    backgroundColor: designTokens.colors.successSurface,
    borderColor: designTokens.colors.successBorder,
  },
  statusCard_rejected: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
  },
  statusTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '800',
  },
  statusMessage: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
  },
  statusCheckButton: {
    alignSelf: 'flex-start',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.xs,
    width: 'auto',
  },
  failedDraftCard: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.md,
  },
  failedDraftTitle: {
    color: designTokens.colors.dangerStrong,
    fontSize: 14,
    fontWeight: '800',
  },
  failedDraftMessage: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 12,
    lineHeight: 18,
  },
  failedDraftNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    lineHeight: 17,
  },
  statusLoadWarning: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.control,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.xs,
  },
  statusLoadWarningText: {
    color: designTokens.provisional.colors.mutedForeground,
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  statusRetryButton: {
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.xs,
    width: 'auto',
  },
  storageWarning: {
    backgroundColor: designTokens.colors.warningSurface,
    borderColor: designTokens.colors.warningBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    padding: designTokens.spacing.md,
  },
  storageWarningText: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 12,
    lineHeight: 18,
  },
  campusHeadingRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
    justifyContent: 'space-between',
  },
  sectionEyebrow: {
    color: designTokens.verified.colors.primary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  filterNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
  },
  campusFilter: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    minHeight: 58,
    paddingHorizontal: designTokens.spacing.md,
  },
  campusPin: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.card,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  campusPinText: {
    color: designTokens.verified.colors.primary,
    fontSize: 19,
    fontWeight: '700',
  },
  campusFilterCopy: {
    flex: 1,
    gap: designTokens.spacing.xxs,
  },
  campusFilterEyebrow: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  campusFilterName: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '700',
  },
  campusFilterChevron: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 26,
    lineHeight: 30,
  },
  contentFilterSection: {
    gap: designTokens.spacing.sm,
  },
  filterHeadingRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 16,
    fontWeight: '800',
  },
  filterRow: {
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.card,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.xs,
  },
  filterChip: {
    alignItems: 'center',
    borderRadius: designTokens.radii.control,
    flex: 1,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.md,
  },
  filterChipSelected: {
    backgroundColor: designTokens.verified.colors.white,
    shadowColor: designTokens.colors.shadow,
    shadowOffset: designTokens.elevation.offsetSmall,
    shadowOpacity: designTokens.elevation.shadowOpacitySoft,
    shadowRadius: designTokens.elevation.shadowRadiusSmall,
    elevation: designTokens.elevation.subtle,
  },
  filterChipText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    fontWeight: '600',
  },
  filterChipTextSelected: {
    color: designTokens.verified.colors.primary,
    fontWeight: '800',
  },
  modalBackdrop: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.scrim,
    flex: 1,
    justifyContent: 'center',
    padding: designTokens.spacing.xxl,
  },
  infoDialog: {
    backgroundColor: designTokens.verified.colors.white,
    borderRadius: designTokens.radii.large,
    gap: designTokens.spacing.md,
    maxWidth: 420,
    padding: designTokens.spacing.xl,
    width: '100%',
  },
  infoTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 19,
    fontWeight: '800',
  },
  infoMessage: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 14,
    lineHeight: 21,
  },
  pressed: {
    opacity: 0.82,
  },
});
