import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaFrame } from 'react-native-safe-area-context';

import { BackendFailure } from '@/src/backend/errors';
import { backendRepository, safetyRepository } from '@/src/backend/runtime';
import type {
  BackendRepository,
  CampusOption,
  CampusSlug,
  CommunityDiscoveryItem,
  InterestOption,
  InterestSlug,
} from '@/src/backend/types';
import { AppShell } from '@/src/components/AppShell';
import { Button } from '@/src/components/Button';
import { CampusMoments, CampusFilterChip, CommunityGroupCard, DiscoverGroupSkeleton, DiscoverHero, FilterLabel, SectionCount } from '@/src/components/DiscoverVisuals';
import { ReportSheet } from '@/src/components/safety/ReportSheet';
import type { SafetyRepository, SafetyTarget } from '@/src/safety/types';
import { EmptyState } from '@/src/components/EmptyState';
import { InterestChip } from '@/src/components/InterestChip';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { designTokens } from '@/src/theme/tokens';

type DiscoverScreenProps = {
  repository?: BackendRepository;
  safety?: SafetyRepository;
};

type FailureDetails = {
  message: string;
  retryable: boolean;
};

type DiscoveryViewState = {
  repository: BackendRepository;
  queryKey: string;
  items: CommunityDiscoveryItem[];
  nextCursor: string | null;
  error: FailureDetails | null;
  isLoadingMore: boolean;
};

type CatalogViewState = {
  repository: BackendRepository;
  error: FailureDetails | null;
};

function describeFailure(error: unknown, fallbackMessage: string): FailureDetails {
  if (error instanceof BackendFailure) {
    return {
      message: error.code === 'BACKEND_UNAVAILABLE' ? fallbackMessage : error.message,
      retryable: error.retryable,
    };
  }
  return { message: fallbackMessage, retryable: true };
}

function appendUniqueItems(
  existingItems: CommunityDiscoveryItem[],
  nextItems: CommunityDiscoveryItem[],
): CommunityDiscoveryItem[] {
  const seenIds = new Set(existingItems.map((item) => item.id));
  const appended: CommunityDiscoveryItem[] = [];

  for (const item of nextItems) {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      appended.push(item);
    }
  }

  return [...existingItems, ...appended];
}

function splitIntoRows<T>(items: T[], columns: 1 | 2): T[][] {
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += columns) {
    rows.push(items.slice(index, index + columns));
  }
  return rows;
}

export function DiscoverScreen({ repository = backendRepository, safety = safetyRepository }: DiscoverScreenProps) {
  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [interests, setInterests] = useState<InterestOption[]>([]);
  const [selectedCampus, setSelectedCampus] = useState<CampusSlug | null>(null);
  const [selectedInterest, setSelectedInterest] = useState<InterestSlug | null>(null);
  const [loadedRepository, setLoadedRepository] = useState<BackendRepository | null>(null);
  const [catalogState, setCatalogState] = useState<CatalogViewState | null>(null);
  const [discoveryState, setDiscoveryState] = useState<DiscoveryViewState | null>(null);
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<SafetyTarget | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [discoveryAttempt, setDiscoveryAttempt] = useState(0);
  const requestSequence = useRef(0);
  const paginationRequestKey = useRef<string | null>(null);
  const campusPreferenceSequence = useRef(0);
  const confirmedCampusRef = useRef<CampusSlug | null>(null);
  const campusPreferenceQueue = useRef<Promise<void>>(Promise.resolve());
  const isMountedRef = useRef(true);
  const lastAnimatedQueryKey = useRef<string | null>(null);
  const resultOpacity = useRef(new Animated.Value(1)).current;
  const resultAnimation = useRef<ReturnType<typeof Animated.timing> | null>(null);
  const reduceMotion = useReducedMotion();
  const safeAreaFrame = useSafeAreaFrame();
  const compactLayout = safeAreaFrame.width < 380;
  const columns: 1 | 2 = safeAreaFrame.width < 360 ? 1 : 2;

  const catalogReady = loadedRepository === repository;
  const catalogError = catalogState?.repository === repository ? catalogState.error : null;
  const isCatalogLoading = !catalogReady && catalogError === null;
  const queryKey = JSON.stringify([selectedCampus, selectedInterest, discoveryAttempt]);
  const currentDiscoveryState = discoveryState?.repository === repository
    && discoveryState.queryKey === queryKey
    ? discoveryState
    : null;
  const groups = currentDiscoveryState?.items ?? [];
  const nextCursor = currentDiscoveryState?.nextCursor ?? null;
  const discoveryError = currentDiscoveryState?.error ?? null;
  const isLoadingMore = currentDiscoveryState?.isLoadingMore ?? false;
  const isDiscoveryLoading = catalogReady && currentDiscoveryState === null;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      requestSequence.current += 1;
      campusPreferenceSequence.current += 1;
      resultAnimation.current?.stop();
    };
  }, []);

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      repository.getCampuses(),
      repository.getInterests(),
      repository.getSelectedCampus(),
    ])
      .then(([nextCampuses, nextInterests, savedCampus]) => {
        if (!isActive) return;
        setCampuses(nextCampuses);
        setInterests(nextInterests);
        setSelectedCampus(savedCampus);
        confirmedCampusRef.current = savedCampus;
        setCatalogState({ repository, error: null });
        setLoadedRepository(repository);
      })
      .catch((loadError: unknown) => {
        if (!isActive) return;
        setCatalogState({
          repository,
          error: describeFailure(
            loadError,
            'We could not reach the campus catalogue. Check your connection and try again.',
          ),
        });
      });

    return () => {
      isActive = false;
    };
  }, [repository, loadAttempt]);

  useEffect(() => {
    if (!catalogReady) return undefined;

    let isActive = true;
    const requestId = ++requestSequence.current;
    void repository.discoverCommunity(selectedCampus, selectedInterest, null)
      .then((page) => {
        if (!isActive || requestSequence.current !== requestId) return;
        setDiscoveryState({
          repository,
          queryKey,
          items: appendUniqueItems([], page.items),
          nextCursor: page.nextCursor,
          error: null,
          isLoadingMore: false,
        });
      })
      .catch((loadError: unknown) => {
        if (!isActive || requestSequence.current !== requestId) return;
        setDiscoveryState({
          repository,
          queryKey,
          items: [],
          nextCursor: null,
          error: describeFailure(
            loadError,
            'We could not load campus groups. Check your connection and try again.',
          ),
          isLoadingMore: false,
        });
      });

    return () => {
      isActive = false;
      if (requestSequence.current === requestId) requestSequence.current += 1;
    };
  }, [repository, catalogReady, selectedCampus, selectedInterest, discoveryAttempt, queryKey]);

  useEffect(() => {
    if (reduceMotion) {
      resultAnimation.current?.stop();
      resultOpacity.setValue(1);
    }
    if (groups.length === 0) return undefined;
    if (lastAnimatedQueryKey.current === null) {
      lastAnimatedQueryKey.current = queryKey;
      resultOpacity.setValue(1);
      return undefined;
    }
    if (lastAnimatedQueryKey.current === queryKey) return undefined;

    lastAnimatedQueryKey.current = queryKey;
    resultAnimation.current?.stop();
    if (reduceMotion) {
      resultOpacity.setValue(1);
      return undefined;
    }

    resultOpacity.setValue(0.96);
    resultAnimation.current = Animated.timing(resultOpacity, {
      toValue: 1,
      duration: designTokens.motion.duration.standard,
      easing: Easing.bezier(...designTokens.motion.easing.standard),
      useNativeDriver: Platform.OS !== 'web',
    });
    resultAnimation.current.start();
    return () => resultAnimation.current?.stop();
  }, [groups.length, queryKey, reduceMotion, resultOpacity]);

  const handleRetry = () => {
    if (!catalogReady) {
      setCatalogState(null);
      setLoadAttempt((attempt) => attempt + 1);
      return;
    }
    setDiscoveryAttempt((attempt) => attempt + 1);
  };

  const handleCampusSelect = async (campus: CampusSlug | null) => {
    if (!catalogReady) return;

    const requestId = ++campusPreferenceSequence.current;
    setPreferenceError(null);
    setSelectedCampus(campus);

    // Keep device writes in selection order, so a slow earlier save cannot overwrite a newer tap.
    const save = campusPreferenceQueue.current
      .catch(() => undefined)
      .then(() => repository.setSelectedCampus(campus));
    campusPreferenceQueue.current = save;

    try {
      await save;
      confirmedCampusRef.current = campus;
    } catch {
      if (!isMountedRef.current || requestId !== campusPreferenceSequence.current) return;
      setSelectedCampus(confirmedCampusRef.current);
      setPreferenceError('We could not save that campus filter. Your previous selection has been restored.');
    }
  };

  const handleClearFilters = () => {
    setSelectedInterest(null);
    if (selectedCampus !== null) {
      void handleCampusSelect(null);
    }
  };

  const handleLoadMore = async () => {
    const currentPage = currentDiscoveryState;
    if (
      !currentPage?.nextCursor
      || currentPage.isLoadingMore
      || paginationRequestKey.current === queryKey
    ) return;

    const cursor = currentPage.nextCursor;
    const requestId = requestSequence.current;
    paginationRequestKey.current = queryKey;
    setDiscoveryState((current) => current?.repository === repository && current.queryKey === queryKey
      ? { ...current, error: null, isLoadingMore: true }
      : current);

    try {
      const page = await repository.discoverCommunity(selectedCampus, selectedInterest, cursor);
      if (!isMountedRef.current || requestSequence.current !== requestId) return;

      if (page.nextCursor === cursor) {
        setDiscoveryState((current) => current?.repository === repository && current.queryKey === queryKey
          ? {
            ...current,
            nextCursor: null,
            error: {
              message: 'The next page did not advance. Refresh groups to start from the beginning.',
              retryable: true,
            },
            isLoadingMore: false,
          }
          : current);
        return;
      }

      setDiscoveryState((current) => current?.repository === repository && current.queryKey === queryKey
        ? {
          ...current,
          items: appendUniqueItems(current.items, page.items),
          nextCursor: page.nextCursor,
          error: null,
          isLoadingMore: false,
        }
        : current);
    } catch (loadError: unknown) {
      if (!isMountedRef.current || requestSequence.current !== requestId) return;
      setDiscoveryState((current) => current?.repository === repository && current.queryKey === queryKey
        ? {
          ...current,
          error: describeFailure(
            loadError,
            'More groups could not be loaded. Check your connection and retry.',
          ),
          isLoadingMore: false,
        }
        : current);
    } finally {
      if (paginationRequestKey.current === queryKey) {
        paginationRequestKey.current = null;
      }
    }
  };

  const campusLabels = new Map(campuses.map((campus) => [campus.slug, campus.label]));
  const interestLabels = new Map(interests.map((interest) => [interest.slug, interest.label]));
  const groupRows = splitIntoRows(groups, columns);
  const hasActiveFilters = selectedCampus !== null || selectedInterest !== null;

  return (
    <AppShell
      backendMode={repository.mode}
      title="Discover"
      subtitle="Campus communities and shared interests"
    >
      <FlatList
        contentContainerStyle={styles.content}
        data={!catalogError && !(discoveryError && groups.length === 0) && !isCatalogLoading && !isDiscoveryLoading ? groupRows : []}
        keyExtractor={(row) => row[0]!.id}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        testID={columns === 1 ? 'discover-group-grid-1-column' : 'discover-group-grid-2-column'}
        ListHeaderComponent={<View style={styles.listSection}>
          <DiscoverHero compact={compactLayout} />

          <View style={styles.filterSection}>
            <View style={styles.filterHeadingRow}>
              <FilterLabel>Choose a campus</FilterLabel>
              <Text style={styles.filterHint}>One campus at a time</Text>
            </View>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              <CampusFilterChip
                label="All campuses"
                selected={selectedCampus === null}
                disabled={!catalogReady}
                onPress={() => void handleCampusSelect(null)}
              />
              {campuses.map((campus) => (
                <CampusFilterChip
                  key={campus.slug}
                  label={campus.label}
                  selected={selectedCampus === campus.slug}
                  disabled={!catalogReady}
                  onPress={() => void handleCampusSelect(campus.slug)}
                />
              ))}
            </ScrollView>
          </View>

          <View style={styles.filterSection}>
            <View style={styles.filterHeadingRow}>
              <FilterLabel>Explore by interest</FilterLabel>
              <Text style={styles.filterHint}>Pick one</Text>
            </View>
            <ScrollView
              horizontal
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
            >
              <InterestChip
                label="All interests"
                selected={selectedInterest === null}
                disabled={!catalogReady}
                onPress={() => setSelectedInterest(null)}
              />
              {interests.map((interest) => (
                <InterestChip
                  key={interest.slug}
                  label={interest.label}
                  selected={selectedInterest === interest.slug}
                  disabled={!catalogReady}
                  onPress={() => setSelectedInterest((current) => current === interest.slug ? null : interest.slug)}
                />
              ))}
            </ScrollView>
          </View>

          {preferenceError ? (
            <View accessibilityLiveRegion="assertive" style={styles.preferenceError}>
              <Text accessibilityRole="alert" style={styles.preferenceErrorText}>{preferenceError}</Text>
            </View>
          ) : null}

          {catalogError ? (
            <RetryPanel
              error={catalogError}
              onRetry={handleRetry}
              retryLabel="Retry catalogue"
            />
          ) : discoveryError && groups.length === 0 ? (
            <RetryPanel
              error={discoveryError}
              onRetry={handleRetry}
              retryLabel="Retry groups"
            />
          ) : isCatalogLoading || isDiscoveryLoading ? (
            <DiscoverGroupSkeleton columns={columns} />
          ) : (
            <>
              {discoveryError ? (
                <View accessibilityLiveRegion="polite" style={styles.inlineError}>
                  <View style={styles.inlineErrorCopy}>
                    <Text accessibilityRole="alert" style={styles.inlineErrorText}>{discoveryError.message}</Text>
                  </View>
                  <Button
                    accessibilityLabel={nextCursor ? 'Retry loading more groups' : 'Refresh groups'}
                    onPress={nextCursor ? () => void handleLoadMore() : handleRetry}
                    variant="ghost"
                    style={styles.inlineRetryButton}
                  >
                    {nextCursor ? 'Retry' : 'Refresh'}
                  </Button>
                </View>
              ) : null}

              <View style={styles.groupSectionHeader}>
                <View style={styles.groupTitleBlock}>
                  <Text accessibilityRole="header" style={styles.groupSectionTitle}>Interest groups</Text>
                  <Text style={styles.groupSectionSubtitle}>Find a community built around what you enjoy.</Text>
                </View>
                <SectionCount count={groups.length} />
              </View>

              {groups.length === 0 ? (
                <EmptyState
                  action={hasActiveFilters ? { label: 'Clear filters', onPress: handleClearFilters } : undefined}
                  message={hasActiveFilters
                    ? 'Try another campus or interest, or clear your filters to see every community.'
                    : 'There are no campus groups to show right now. Check back again soon.'}
                  title={hasActiveFilters ? 'No groups match these filters' : 'No groups yet'}
                />
              ) : null}
            </>
          )}
        </View>}
        renderItem={({ item: row }) => (
          <Animated.View style={[styles.groupRow, { opacity: resultOpacity }]}>
            {row.map((group) => (
              <CommunityGroupCard
                key={group.id}
                campusLabel={campusLabels.get(group.campusSlug) ?? group.campusSlug}
                group={group}
                interestLabels={interestLabels}
                onReport={(item) => setReportTarget({ type: 'group', id: item.id, label: 'this group' })}
              />
            ))}
            {columns === 2 && row.length === 1 ? <View style={styles.gridPlaceholder} /> : null}
          </Animated.View>
        )}
        ListFooterComponent={!catalogError && !(discoveryError && groups.length === 0) && !isCatalogLoading && !isDiscoveryLoading ? (
          <View style={styles.listSection}>
            <Text style={styles.sortNote}>
              Groups are listed A–Z by title. No popularity or profile scores are used.
            </Text>

            {nextCursor && discoveryError === null ? (
              <Button
                accessibilityLabel="Load more groups"
                disabled={isLoadingMore}
                loading={isLoadingMore}
                onPress={() => void handleLoadMore()}
                variant="secondary"
              >
                Load more groups
              </Button>
            ) : null}

            {nextCursor === null && discoveryError === null && groups.length > 0 ? (
              <View accessibilityLiveRegion="polite" style={styles.endOfList}>
                <Text style={styles.endOfListText}>You’re all caught up.</Text>
              </View>
            ) : null}

            {repository.mode === 'demo' ? <CampusMoments /> : null}
          </View>
        ) : undefined}
      />

      <ReportSheet
        onClose={() => setReportTarget(null)}
        mode={repository.mode}
        repository={safety}
        onSubmitted={(blocked) => {
          if (blocked) setDiscoveryAttempt((attempt) => attempt + 1);
        }}
        target={reportTarget}
        visible={reportTarget !== null}
      />
    </AppShell>
  );
}

type RetryPanelProps = {
  error: FailureDetails;
  retryLabel: string;
  onRetry: () => void;
};

function RetryPanel({ error, retryLabel, onRetry }: RetryPanelProps) {
  return (
    <View style={styles.retryPanel}>
      <View style={styles.retryIcon}>
        <Text accessibilityElementsHidden style={styles.retryIconText}>↻</Text>
      </View>
      <Text accessibilityRole="header" style={styles.retryTitle}>
        {error.retryable ? 'Connection hiccup' : 'We could not load this page'}
      </Text>
      <Text accessibilityRole="alert" style={styles.retryMessage}>{error.message}</Text>
      {error.retryable ? (
        <Text style={styles.retryHint}>Check your connection, then try again.</Text>
      ) : null}
      <Button onPress={onRetry} variant="secondary">{retryLabel}</Button>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: designTokens.spacing.lg,
    paddingBottom: designTokens.spacing.xxxxl,
  },
  listSection: {
    gap: designTokens.spacing.lg,
  },
  notice: {
    backgroundColor: designTokens.colors.warningSurface,
    borderColor: designTokens.colors.warningBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    padding: designTokens.spacing.md,
  },
  noticeText: {
    color: designTokens.provisional.colors.foreground,
    lineHeight: 19,
  },
  filterSection: {
    gap: designTokens.spacing.sm,
  },
  filterHeadingRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    justifyContent: 'space-between',
  },
  filterHint: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
  },
  chipRow: {
    gap: designTokens.spacing.sm,
    paddingRight: designTokens.spacing.xs,
  },
  preferenceError: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  preferenceErrorText: {
    color: designTokens.colors.dangerStrong,
    lineHeight: 19,
  },
  retryPanel: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.colors.borderSubtle,
    borderRadius: designTokens.radii.large,
    borderWidth: 1,
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
  },
  retryIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderRadius: designTokens.radii.card,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
  retryIconText: {
    color: designTokens.verified.colors.primary,
    fontSize: 26,
    fontWeight: '600',
  },
  retryTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  retryMessage: {
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 20,
    textAlign: 'center',
  },
  retryHint: {
    color: designTokens.colors.primaryStrong,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  inlineError: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.xs,
    paddingLeft: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.xs,
  },
  inlineErrorCopy: {
    flex: 1,
    paddingVertical: designTokens.spacing.xs,
  },
  inlineErrorText: {
    color: designTokens.colors.dangerStrong,
    fontSize: 12,
    lineHeight: 18,
  },
  inlineRetryButton: {
    minHeight: designTokens.verified.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.md,
    width: 'auto',
  },
  groupSectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    justifyContent: 'space-between',
    marginTop: designTokens.spacing.xxs,
  },
  groupTitleBlock: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  groupSectionTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 19,
    fontWeight: '800',
  },
  groupSectionSubtitle: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 17,
  },
  groupGrid: {
    gap: designTokens.spacing.md,
  },
  groupRow: {
    alignItems: 'stretch',
    flexDirection: 'row',
    gap: designTokens.spacing.md,
  },
  gridPlaceholder: {
    flex: 1,
  },
  sortNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    lineHeight: 17,
  },
  endOfList: {
    alignItems: 'center',
    paddingVertical: designTokens.spacing.xxs,
  },
  endOfListText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
  },
});
