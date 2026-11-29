import { Bell, ChevronRight, Heart, ShieldCheck, Sparkles, UserRound } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { BackendMode, CampusSlug, InterestSlug } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { PrivateNote, SectionHeading, SurfaceCard } from '@/src/components/profile/ProfilePrimitives';
import { useMyProfile } from '@/src/profile/useMyProfile';
import type { ProfileRepository } from '@/src/profile/types';
import { designTokens } from '@/src/theme/tokens';

const campusLabels: Record<CampusSlug, string> = {
  bweyogerere: 'Bweyogerere',
  namugongo: 'Namugongo',
  lugazi: 'Lugazi',
};

const interestLabels: Record<InterestSlug, string> = {
  reading: 'Reading',
  music: 'Music',
  football: 'Football',
  art: 'Art',
  coding: 'Coding',
  environment: 'Environment',
  'study-skills': 'Study skills',
  'board-games': 'Board games',
};

type ProfileOverviewScreenProps = {
  mode: BackendMode;
  hasSession: boolean;
  repository: ProfileRepository;
  onEdit: () => void;
  onSettings: () => void;
  onNotifications: () => void;
  isDemoSession: boolean;
  unreadNotificationCount: number;
  onSignOut: () => void;
  signingOut?: boolean;
  signOutError?: string | null;
};

export function ProfileOverviewScreen({
  mode,
  hasSession,
  repository,
  onEdit,
  onSettings,
  onNotifications,
  isDemoSession,
  unreadNotificationCount,
  onSignOut,
  signingOut = false,
  signOutError = null,
}: ProfileOverviewScreenProps) {
  const { profile, loading, error, reload } = useMyProfile(repository, hasSession);

  return (
    <ProfileScreenFrame
      mode={mode}
      subtitle="A space that belongs to you"
      title="My Space"
      testID="profile-overview-scroll"
    >
      {loading ? (
        <View accessibilityLiveRegion="polite" style={styles.loadingCard}>
          <ActivityIndicator accessibilityLabel="Loading your private profile" color={designTokens.verified.colors.primary} />
          <Text style={styles.loadingText}>Opening your private space…</Text>
        </View>
      ) : error ? (
        <SurfaceCard>
          <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
          <Button onPress={() => void reload()} variant="secondary">Try again</Button>
        </SurfaceCard>
      ) : profile ? (
        <>
          <SurfaceCard style={styles.heroCard}>
            <View style={styles.identityRow}>
              <View accessible accessibilityLabel="Profile avatar placeholder" style={styles.avatar}>
                {profile.displayName ? (
                  <Text style={styles.avatarInitials}>{profile.displayName.trim().slice(0, 1).toUpperCase()}</Text>
                ) : (
                  <UserRound color={designTokens.verified.colors.primary} size={30} />
                )}
              </View>
              <View style={styles.identityCopy}>
                <Text style={styles.displayName}>{profile.displayName ?? 'Your name'}</Text>
                <Text style={styles.handle}>{profile.campusSlug ? campusLabels[profile.campusSlug] : 'Your ChapChap space'}</Text>
                <View style={[styles.visibilityPill, profile.profileVisibility === 'campus' && styles.campusPill]}>
                  <ShieldCheck color={profile.profileVisibility === 'campus' ? '#117760' : '#5C45A3'} size={14} />
                  <Text style={[styles.visibilityText, profile.profileVisibility === 'campus' && styles.campusVisibilityText]}>
                    {profile.profileVisibility === 'restricted' ? 'Only you' : 'Campus only'}
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.actionRow}>
              <Button onPress={onEdit} style={styles.actionButton} variant="primary">Fix up your space</Button>
              <Button onPress={onSettings} style={styles.actionButton} variant="secondary">Settings</Button>
            </View>
          </SurfaceCard>

          <Pressable
            accessibilityHint="Opens your private in-app notice list. Unread counts are visible only in your own space."
            accessibilityLabel={`What's new${isDemoSession && unreadNotificationCount > 0 ? `, ${unreadNotificationCount} unread` : ''}`}
            accessibilityRole="button"
            onPress={onNotifications}
            style={styles.notificationsCard}
            testID="private-notifications-entry"
          >
            <View style={styles.notificationsIcon}>
              <Bell color="#6048A7" size={20} />
            </View>
            <View style={styles.notificationsCopy}>
              <Text style={styles.notificationsTitle}>What’s new</Text>
              <Text style={styles.notificationsDescription}>
                {isDemoSession ? 'Private, on-device demo notices.' : 'In-app notices are off for real accounts.'}
              </Text>
            </View>
            {isDemoSession && unreadNotificationCount > 0 ? (
              <View accessible accessibilityLabel={`${unreadNotificationCount} unread private notices`} style={styles.notificationsCount}>
                <Text style={styles.notificationsCountText}>{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</Text>
              </View>
            ) : null}
            <ChevronRight color="#8B8594" size={19} />
          </Pressable>

          <SurfaceCard style={styles.introCard}>
            <SectionHeading title="A little about you" detail="Only allow-listed profile details appear here." />
            <Text style={styles.bioText}>{profile.bio || 'Add a short intro that feels like you.'}</Text>
            {profile.pronouns ? <Text style={styles.pronounText}>{formatPronouns(profile.pronouns)}</Text> : null}
            {profile.interestSlugs.length > 0 ? (
              <View style={styles.chipWrap}>
                {profile.interestSlugs.map((slug) => (
                  <View key={slug} style={styles.interestChip}>
                    <Text style={styles.interestChipText}>{interestLabels[slug]}</Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={styles.mutedText}>Your interests will show here when you choose them.</Text>
            )}
          </SurfaceCard>

          <View style={styles.sectionIntro}>
            <SectionHeading title="Little wins, your way" detail="Private milestones — no points, ranks, or comparisons." />
          </View>
          {profile.privateBadges.length > 0 ? (
            <View style={styles.badgeWrap}>
              {profile.privateBadges.map((badge, index) => (
                <SurfaceCard key={badge.key} style={[styles.badgeCard, index % 2 === 1 && styles.badgeCardMint]}>
                  <View style={[styles.badgeIcon, index % 2 === 1 && styles.badgeIconMint]}>
                    {index % 2 === 0
                      ? <Sparkles color="#7049D8" size={19} />
                      : <Heart color="#287A65" size={18} />}
                  </View>
                  <Text style={styles.badgeTitle}>{badge.title}</Text>
                  <Text style={styles.badgeDescription}>{badge.description}</Text>
                </SurfaceCard>
              ))}
            </View>
          ) : (
            <SurfaceCard style={styles.badgeEmpty}>
              <Sparkles color="#7049D8" size={19} />
              <Text style={styles.mutedText}>Your personal milestones will appear as you fill in your space.</Text>
            </SurfaceCard>
          )}

          <PrivateNote>
            This prototype has no public profile browsing, visitor list, or online-status indicator. Your campus visibility choice is saved as a preference only.
          </PrivateNote>

          {signOutError ? <Text accessibilityRole="alert" style={styles.errorText}>{signOutError}</Text> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: signingOut, disabled: signingOut }}
            disabled={signingOut}
            onPress={onSignOut}
            style={styles.signOutButton}
          >
            <Text style={styles.signOutText}>{signingOut ? 'Signing out…' : 'Sign out'}</Text>
          </Pressable>
        </>
      ) : (
        <SurfaceCard>
          <Text style={styles.errorText}>Sign in again to open your private space.</Text>
        </SurfaceCard>
      )}
    </ProfileScreenFrame>
  );
}

function formatPronouns(pronouns: 'he-him' | 'she-her' | 'they-them'): string {
  if (pronouns === 'he-him') return 'He / Him';
  if (pronouns === 'she-her') return 'She / Her';
  return 'They / Them';
}

const styles = StyleSheet.create({
  loadingCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#EAE6F3',
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 100,
    padding: 18,
  },
  loadingText: {
    color: '#5D5968',
    fontSize: 14,
  },
  heroCard: {
    backgroundColor: '#F3EEFF',
    borderColor: '#E8DEFF',
  },
  notificationsCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#EAE6F3',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 11,
    minHeight: 72,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  notificationsIcon: {
    alignItems: 'center',
    backgroundColor: '#F0EBFB',
    borderRadius: 18,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  notificationsCopy: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  notificationsTitle: {
    color: '#26222F',
    fontSize: 14,
    fontWeight: '700',
  },
  notificationsDescription: {
    color: '#716F7B',
    fontSize: 11,
    lineHeight: 16,
  },
  notificationsCount: {
    alignItems: 'center',
    backgroundColor: '#6944CE',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 24,
    minWidth: 24,
    paddingHorizontal: 6,
  },
  notificationsCountText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  identityRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#8B6DF6',
    borderRadius: 37,
    borderWidth: 2.5,
    height: 74,
    justifyContent: 'center',
    position: 'relative',
    width: 74,
  },
  avatarInitials: {
    color: '#6943D2',
    fontSize: 26,
    fontWeight: '800',
  },
  identityCopy: {
    flex: 1,
    gap: 4,
  },
  displayName: {
    color: '#151329',
    fontSize: 22,
    fontWeight: '800',
  },
  handle: {
    color: '#655E75',
    fontSize: 13,
  },
  visibilityPill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#E9E1FF',
    borderRadius: 13,
    flexDirection: 'row',
    gap: 5,
    marginTop: 3,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  campusPill: {
    backgroundColor: '#E1F7EF',
  },
  visibilityText: {
    color: '#5C45A3',
    fontSize: 11,
    fontWeight: '700',
  },
  campusVisibilityText: {
    color: '#117760',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 2,
  },
  actionButton: {
    flex: 1,
    paddingHorizontal: 8,
  },
  introCard: {
    gap: 12,
  },
  bioText: {
    color: '#33303C',
    fontSize: 15,
    lineHeight: 23,
  },
  pronounText: {
    color: '#756C88',
    fontSize: 13,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  interestChip: {
    backgroundColor: '#E9F7F3',
    borderRadius: 16,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  interestChipText: {
    color: '#286D5D',
    fontSize: 12,
    fontWeight: '600',
  },
  mutedText: {
    color: '#716F7B',
    fontSize: 13,
    lineHeight: 19,
  },
  sectionIntro: {
    marginBottom: -4,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  badgeCard: {
    alignItems: 'flex-start',
    backgroundColor: '#FAF7FF',
    borderColor: '#E9E0FF',
    flexBasis: '48%',
    flexGrow: 1,
    gap: 8,
    minWidth: 145,
    padding: 13,
  },
  badgeCardMint: {
    backgroundColor: '#F0FAF7',
    borderColor: '#D7EEE7',
  },
  badgeIcon: {
    alignItems: 'center',
    backgroundColor: '#E8DEFF',
    borderRadius: 15,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  badgeIconMint: {
    backgroundColor: '#DDF4EC',
  },
  badgeTitle: {
    color: '#2C2441',
    fontSize: 13,
    fontWeight: '700',
  },
  badgeDescription: {
    color: '#6F6A78',
    fontSize: 11,
    lineHeight: 16,
  },
  badgeEmpty: {
    alignItems: 'center',
    backgroundColor: '#FAF7FF',
    flexDirection: 'row',
    gap: 10,
  },
  errorText: {
    color: '#7B2430',
    fontSize: 14,
    lineHeight: 21,
  },
  signOutButton: {
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
    minHeight: 46,
    minWidth: 120,
  },
  signOutText: {
    color: '#645A79',
    fontSize: 14,
    fontWeight: '600',
  },
});
