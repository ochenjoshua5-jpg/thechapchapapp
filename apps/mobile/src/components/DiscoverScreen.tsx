import { useEffect, useState } from 'react';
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
  CommunityGroup,
  FictionalMember,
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

export function DiscoverScreen({ repository = backendRepository }: DiscoverScreenProps) {
  const [campuses, setCampuses] = useState<CampusOption[]>([]);
  const [interests, setInterests] = useState<InterestOption[]>([]);
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [members, setMembers] = useState<FictionalMember[]>([]);
  const [selectedCampus, setSelectedCampus] = useState<CampusSlug | null>(null);
  const [selectedInterests, setSelectedInterests] = useState<InterestSlug[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preferenceError, setPreferenceError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isActive = true;

    void Promise.all([
      repository.getCampuses(),
      repository.getInterests(),
      repository.getGroups(),
      repository.getFictionalMembers(),
      repository.getSelectedCampus(),
    ])
      .then(([nextCampuses, nextInterests, nextGroups, nextMembers, savedCampus]) => {
        if (!isActive) {
          return;
        }
        setCampuses(nextCampuses);
        setInterests(nextInterests);
        setGroups(nextGroups);
        setMembers(nextMembers);
        setSelectedCampus(savedCampus);
      })
      .catch((loadError: unknown) => {
        if (!isActive) {
          return;
        }
        setError(loadError instanceof BackendFailure
          ? loadError.message
          : 'The local catalogue could not be loaded. Retry or switch to offline demo mode.');
      })
      .finally(() => {
        if (isActive) {
          setIsLoading(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [repository, loadAttempt]);

  const handleRetry = () => {
    setError(null);
    setIsLoading(true);
    setLoadAttempt((attempt) => attempt + 1);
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

  const visibleGroups = groups.filter((group) =>
    (!selectedCampus || group.campusSlug === selectedCampus)
      && (selectedInterests.length === 0 || selectedInterests.some((interest) => group.interestSlugs.includes(interest))),
  );
  const visibleMembers = members.filter((member) =>
    (!selectedCampus || member.campusSlug === selectedCampus)
      && (selectedInterests.length === 0 || selectedInterests.some((interest) => member.interestSlugs.includes(interest))),
  );
  const campusLabels = new Map(campuses.map((campus) => [campus.slug, campus.label]));
  const interestLabels = new Map(interests.map((interest) => [interest.slug, interest.label]));

  return (
    <AppShell title="Discover" subtitle="Local groups and sample community cards">
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {repository.configurationNotice ? (
          <View accessibilityLiveRegion="polite" style={styles.notice}>
            <Text style={styles.noticeText}>{repository.configurationNotice}</Text>
          </View>
        ) : null}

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
              selected={selectedInterests.length === 0}
              onPress={() => setSelectedInterests([])}
            />
            {interests.map((interest) => (
              <InterestChip
                key={interest.slug}
                label={interest.label}
                selected={selectedInterests.includes(interest.slug)}
                onPress={() => setSelectedInterests((current) => current.includes(interest.slug)
                  ? current.filter((selected) => selected !== interest.slug)
                  : [...current, interest.slug])}
              />
            ))}
          </View>
        </View>

        {preferenceError ? <Text accessibilityRole="alert" style={styles.errorText}>{preferenceError}</Text> : null}

        {isLoading ? (
          <View accessibilityLiveRegion="polite" style={styles.loading}>
            <ActivityIndicator accessibilityLabel="Loading local catalogue" color={designTokens.verified.colors.primary} />
            <Text style={styles.mutedText}>Loading local sample catalogue…</Text>
          </View>
        ) : error ? (
          <View style={styles.errorCard}>
            <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
            <Button onPress={handleRetry} variant="secondary">
              Retry catalogue
            </Button>
          </View>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Sample groups</Text>
              <Text style={styles.count}>{visibleGroups.length}</Text>
            </View>
            {visibleGroups.length > 0 ? visibleGroups.map((group) => (
              <GroupCard
                key={group.id}
                group={group}
                campusLabel={campusLabels.get(group.campusSlug) ?? group.campusSlug}
                interestLabels={interestLabels}
              />
            )) : (
              <EmptyState title="No sample groups" message="Try a different campus or interest filter." />
            )}

            <View style={[styles.sectionHeader, styles.memberHeader]}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>Fictional sample members</Text>
              <Text style={styles.count}>{visibleMembers.length}</Text>
            </View>
            <Text style={styles.disclaimer}>
              These made-up names and interests are local demo examples only. They do not represent real students or accounts.
            </Text>
            {visibleMembers.length > 0 ? visibleMembers.map((member) => (
              <MemberCard
                key={member.id}
                member={member}
                campusLabel={campusLabels.get(member.campusSlug) ?? member.campusSlug}
                interestLabels={interestLabels}
              />
            )) : (
              <EmptyState title="No sample members" message="Try a different campus or interest filter." />
            )}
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
  group: CommunityGroup;
  campusLabel: string;
  interestLabels: Map<InterestSlug, string>;
};

function GroupCard({ group, campusLabel, interestLabels }: GroupCardProps) {
  return (
    <View style={styles.card}>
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

type MemberCardProps = {
  member: FictionalMember;
  campusLabel: string;
  interestLabels: Map<InterestSlug, string>;
};

function MemberCard({ member, campusLabel, interestLabels }: MemberCardProps) {
  const initials = member.displayName
    .split(' ')
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join('');

  return (
    <View style={styles.memberCard}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.avatar}>
        <Text style={styles.avatarText}>{initials}</Text>
      </View>
      <View style={styles.memberDetails}>
        <Text style={styles.cardTitle}>{member.displayName}</Text>
        <Text style={styles.memberLabel}>Fictional demo profile</Text>
        <CampusPill label={campusLabel} />
        <View style={styles.tagRow}>
          {member.interestSlugs.map((slug) => (
            <Text key={slug} style={styles.tag}>{interestLabels.get(slug) ?? slug}</Text>
          ))}
        </View>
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
  memberHeader: {
    marginTop: 8,
  },
  disclaimer: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
  memberCard: {
    alignItems: 'flex-start',
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.verified.colors.divider,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 14,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#F0EBFF',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  avatarText: {
    color: designTokens.verified.colors.primary,
    fontWeight: '800',
  },
  memberDetails: {
    flex: 1,
    gap: 8,
  },
  memberLabel: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    fontWeight: '600',
  },
});
