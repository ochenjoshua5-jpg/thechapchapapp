import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { BackendFailure } from '@/src/backend/errors';
import { backendRepository } from '@/src/backend/runtime';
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
import { CampusPill } from '@/src/components/CampusPill';
import { EmptyState } from '@/src/components/EmptyState';
import { InterestChip } from '@/src/components/InterestChip';
import { designTokens } from '@/src/theme/tokens';

type DiscoverScreenProps = {
  repository?: BackendRepository;
};

type DiscoveryViewState = {
  repository: BackendRepository;
  queryKey: string;
  items: CommunityDiscoveryItem[];
  nextCursor: string | null;
  error: string | null;
  isLoadingMore: boolean;
};

type CatalogViewState = {
  repository: BackendRepository;
  error: string | null;
};

export function DiscoverScreen({ repository = backendRepository }: DiscoverScreenProps) {
  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [interests, setInterests] = useState<InterestOption[]>([]);
  const [selectedCampus, setSelectedCampus] = useState<CampusSlug | null>(null);
  const [selectedInterest, setSelectedInterest] = useState<InterestSlug | null>(null);
  const [loadedRepository, setLoadedRepository] = useState<BackendRepository | null>(null);
  const [catalogState, setCatalogState] = useState<CatalogViewState | null>(null);
  const [discoveryState, setDiscoveryState] = useState<DiscoveryViewState | null>(null);
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [discoveryAttempt, setDiscoveryAttempt] = useState(0);
  const requestSequence = useRef(0);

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
        setCatalogState({ repository, error: null });
        setLoadedRepository(repository);
      })
      .catch((loadError: unknown) => {
        if (!isActive) return;
        setCatalogState({
          repository,
          error: loadError instanceof BackendFailure
            ? loadError.message
            : 'The local catalogue could not be loaded. Retry or switch to offline demo mode.',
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
          items: page.items,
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
          error: loadError instanceof BackendFailure
            ? loadError.message
            : 'Community groups could not be loaded. Check your connection and retry.',
          isLoadingMore: false,
        });
      });

    return () => {
      isActive = false;
      if (requestSequence.current === requestId) requestSequence.current += 1;
    };
  }, [repository, catalogReady, selectedCampus, selectedInterest, discoveryAttempt, queryKey]);

  const handleRetry = () => {
    if (!catalogReady) {
      setCatalogState(null);
      setLoadAttempt((attempt) => attempt + 1);
      return;
    }
    setDiscoveryAttempt((attempt) => attempt + 1);
  };

  const handleCampusSelect = async (campus: CampusSlug | null) => {
    const previousCampus = selectedCampus;
    setPreferenceError(null);
    setSelectedCampus(campus);
    try {
      await repository.setSelectedCampus(campus);
    } catch {
      setSelectedCampus(previousCampus);
      setPreferenceError('Your campus filter could not be saved on this device. Please try again.');
    }
  };

  const handleLoadMore = async () => {
    const currentPage = currentDiscoveryState;
    if (!currentPage?.nextCursor || currentPage.isLoadingMore) return;
    const cursor = currentPage.nextCursor;
    const requestId = requestSequence.current;
    setDiscoveryState((current) => current?.repository === repository && current.queryKey === queryKey
      ? { ...current, error: null, isLoadingMore: true }
      : current);

    try {
      const page = await repository.discoverCommunity(selectedCampus, selectedInterest, cursor);
      if (requestSequence.current !== requestId) return;
      setDiscoveryState((current) => {
        if (current?.repository !== repository || current.queryKey !== queryKey) return current;
        const existingIds = new Set(current.items.map((group) => group.id));
        return {
          ...current,
          items: [...current.items, ...page.items.filter((group) => !existingIds.has(group.id))],
          nextCursor: page.nextCursor,
          error: null,
          isLoadingMore: false,
        };
      });
    } catch (loadError: unknown) {
      if (requestSequence.current !== requestId) return;
      setDiscoveryState((current) => current?.repository === repository && current.queryKey === queryKey
        ? {
          ...current,
          error: loadError instanceof BackendFailure
            ? loadError.message
            : 'More groups could not be loaded. Retry when your connection is ready.',
          isLoadingMore: false,
        }
        : current);
    }
  };

  const campusLabels = new Map(campuses.map((campus) => [campus.slug, campus.label]));
  const interestLabels = new Map(interests.map((interest) => [interest.slug, interest.label]));

  return (
    <AppShell title="Discover" subtitle="Campus communities and shared interests">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {repository.configurationNotice ? (
          <View accessibilityLiveRegion="polite" style={styles.notice}>
            <Text style={styles.noticeText}>{repository.configurationNotice}</Text>
          </View>
        ) : null}

        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.introTitle}>Find a group for what you love.</Text>
          <Text style={styles.introDescription}>Explore school communities by campus and interest.</Text>
        </View>

        <View style={styles.filterSection}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Choose a campus</Text>
          <View style={styles.chipRow}>
            <CampusFilterChip
              label="All campuses"
              selected={selectedCampus === null}
              onPress={() => void handleCampusSelect(null)}
            />
            {campuses.map((campus) => (
              <CampusFilterChip
                key={campus.slug}
                label={campus.label}
                selected={selectedCampus === campus.slug}
                onPress={() => void handleCampusSelect(campus.slug)}
              />
            ))}
          </View>
        </View>

        <View style={styles.filterSection}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Filter by interest</Text>
          <View style={styles.chipRow}>
            <InterestChip
              label="All interests"
              selected={selectedInterest === null}
              onPress={() => setSelectedInterest(null)}
            />
            {interests.map((interest) => (
              <InterestChip
                key={interest.slug}
                label={interest.label}
                selected={selectedInterest === interest.slug}
                onPress={() => setSelectedInterest((current) => current === interest.slug ? null : interest.slug)}
              />
            ))}
          </View>
        </View>

        {preferenceError ? <Text accessibilityRole="alert" style={styles.errorText}>{preferenceError}</Text> : null}

        {catalogError ? (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>{catalogError}</Text>
            <Button onPress={handleRetry} variant="secondary">Retry catalogue</Button>
          </View>
        ) : discoveryError && groups.length === 0 ? (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>{discoveryError}</Text>
            <Button onPress={handleRetry} variant="secondary">Retry groups</Button>
          </View>
        ) : isCatalogLoading || isDiscoveryLoading ? (
          <View accessibilityLiveRegion="polite" style={styles.loading}>
            <ActivityIndicator accessibilityLabel="Loading community groups" color={designTokens.verified.colors.primary} />
            <Text style={styles.mutedText}>Loading campus groups…</Text>
          </View>
        ) : (
          <>
            {discoveryError ? (
              <View accessibilityLiveRegion="polite" style={styles.inlineError}>
                <Text accessibilityRole="alert" style={styles.errorText}>{discoveryError}</Text>
              </View>
            ) : null}
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Interest groups</Text>
              <Text accessibilityLabel={`${groups.length} groups loaded`} style={styles.count}>{groups.length}</Text>
            </View>
            {groups.length > 0 ? groups.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                campusLabel={campusLabels.get(group.campusSlug) ?? group.campusSlug}
                interestLabels={interestLabels}
              />
            )) : (
              <EmptyState title="No groups found" message="Try a different campus or interest filter." />
            )}
            <Text style={styles.sortNote}>Groups are sorted A–Z. Discovery does not use profile, popularity, or compatibility scores.</Text>
            {nextCursor ? (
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
          </>
        )}
      </ScrollView>
    </AppShell>
  );
}

type CampusFilterChipProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
};

function CampusFilterChip({ label, selected, onPress }: CampusFilterChipProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.campusChip, selected && styles.campusChipSelected, pressed && styles.pressed]}
    >
      <Text style={[styles.campusChipLabel, selected && styles.campusChipLabelSelected]}>{label}</Text>
    </Pressable>
  );
}

type GroupCardProps = {
  group: CommunityDiscoveryItem;
  campusLabel: string;
  interestLabels: Map<InterestSlug, string>;
};

function GroupCard({ group, campusLabel, interestLabels }: GroupCardProps) {
  return (
    <View accessible accessibilityRole="summary" style={styles.card}>
      <View style={styles.cardHeader}>
        <Text accessibilityRole="header" style={styles.cardTitle}>{group.title}</Text>
        <CampusPill label={campusLabel} />
      </View>
      <Text style={styles.cardDescription}>{group.summary}</Text>
      <View style={styles.tagRow}>
        {group.interestSlugs.map((slug) => (
          <Text key={slug} style={styles.tag}>{interestLabels.get(slug) ?? slug}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 14,
    paddingBottom: 28,
  },
  notice: {
    backgroundColor: '#FFF8E8',
    borderColor: '#E6C66A',
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  noticeText: {
    color: designTokens.provisional.colors.foreground,
    lineHeight: 19,
  },
  intro: {
    backgroundColor: '#F4F0FF',
    borderRadius: 18,
    gap: 6,
    padding: 16,
  },
  introTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 20,
    fontWeight: '800',
  },
  introDescription: {
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 20,
  },
  filterSection: {
    gap: 9,
  },
  sectionTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 17,
    fontWeight: '700',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  campusChip: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.provisional.colors.border,
    borderRadius: designTokens.verified.dimensions.pillRadius,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: designTokens.verified.dimensions.minimumTouchTarget,
    paddingHorizontal: 14,
  },
  campusChipSelected: {
    backgroundColor: designTokens.verified.colors.primary,
    borderColor: designTokens.verified.colors.primary,
  },
  campusChipLabel: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '600',
  },
  campusChipLabelSelected: {
    color: designTokens.verified.colors.white,
  },
  pressed: {
    opacity: 0.82,
  },
  loading: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: 28,
  },
  mutedText: {
    color: designTokens.provisional.colors.mutedForeground,
    textAlign: 'center',
  },
  errorCard: {
    backgroundColor: '#FFF4F4',
    borderColor: '#F0C2C6',
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
    padding: 14,
  },
  inlineError: {
    backgroundColor: '#FFF4F4',
    borderRadius: 12,
    padding: 12,
  },
  errorText: {
    color: '#7B2430',
    lineHeight: 20,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    marginTop: 8,
  },
  count: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.verified.colors.divider,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    padding: 14,
  },
  cardHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: designTokens.provisional.colors.foreground,
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '700',
  },
  cardDescription: {
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 20,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tag: {
    backgroundColor: designTokens.verified.colors.inputDefault,
    borderRadius: 999,
    color: designTokens.provisional.colors.foreground,
    fontSize: 12,
    overflow: 'hidden',
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  sortNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
  },
});
