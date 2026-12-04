import { Bell, ChevronRight, Heart, ShieldCheck, Sparkles, UserRound } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { CampusSlug, InterestSlug } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { PrivateNote, SectionHeading, SurfaceCard } from '@/src/components/profile/ProfilePrimitives';
import { useMyProfile } from '@/src/profile/useMyProfile';
import type { ProfileRepository } from '@/src/profile/types';
import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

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
  hasSession: boolean;
  repository: ProfileRepository;
  onEdit: () => void;
  onSettings: () => void;
  onNotifications: () => void;
  isDemoSession: boolean;
  /** True when the notifications repository can report unread counts for this account. */
  noticesEnabled?: boolean;
  unreadNotificationCount: number;
  onSignOut: () => void;
  signingOut?: boolean;
  signOutError?: string | null;
};

export function ProfileOverviewScreen({
  hasSession,
  repository,
  onEdit,
  onSettings,
  onNotifications,
  isDemoSession,
  noticesEnabled = isDemoSession,
  unreadNotificationCount,
  onSignOut,
  signingOut = false,
  signOutError = null,
}: ProfileOverviewScreenProps) {
  const { profile, loading, error, reload } = useMyProfile(repository, hasSession);

  return (
    <ProfileScreenFrame
      subtitle="A space that belongs to you"
      title="My Space"
      testID="profile-overview-scroll"
    >
      {loading ? (
        <View accessibilityLiveRegion="polite" style={styles.loadingCard}>
          <LoadingIndicator accessibilityLabel="Loading your private profile" color={designTokens.verified.colors.primary} />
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
                  <ShieldCheck color={profile.profileVisibility === 'campus' ? designTokens.colors.success : designTokens.colors.primaryDeep} size={14} />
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
            accessibilityLabel={`What's new${noticesEnabled && unreadNotificationCount > 0 ? `, ${unreadNotificationCount} unread` : ''}`}
            accessibilityRole="button"
            onPress={onNotifications}
            style={styles.notificationsCard}
            testID="private-notifications-entry"
          >
            <View style={styles.notificationsIcon}>
              <Bell color={designTokens.colors.primaryDeep} size={20} />
            </View>
            <View style={styles.notificationsCopy}>
              <Text style={styles.notificationsTitle}>What’s new</Text>
              <Text style={styles.notificationsDescription}>
                {noticesEnabled ? (isDemoSession ? 'Private notices saved on this device.' : 'Private in-app notices for your account.') : 'In-app notices are not available for this account yet.'}
              </Text>
            </View>
            {noticesEnabled && unreadNotificationCount > 0 ? (
              <View accessible accessibilityLabel={`${unreadNotificationCount} unread private notices`} style={styles.notificationsCount}>
                <Text style={styles.notificationsCountText}>{unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}</Text>
              </View>
            ) : null}
            <ChevronRight color={designTokens.colors.mutedStrong} size={19} />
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
                      ? <Sparkles color={designTokens.colors.primaryStrong} size={19} />
                      : <Heart color={designTokens.colors.success} size={18} />}
                  </View>
                  <Text style={styles.badgeTitle}>{badge.title}</Text>
                  <Text style={styles.badgeDescription}>{badge.description}</Text>
                </SurfaceCard>
              ))}
            </View>
          ) : (
            <SurfaceCard style={styles.badgeEmpty}>
              <Sparkles color={designTokens.colors.primaryStrong} size={19} />
              <Text style={styles.mutedText}>Your personal milestones will appear as you fill in your space.</Text>
            </SurfaceCard>
          )}

          <PrivateNote>
            Public profile browsing, visitor lists, and online status are not available. Your campus visibility choice is saved as a preference only.
          </PrivateNote>

          {signOutError ? <Text accessibilityRole="alert" style={styles.errorText}>{signOutError}</Text> : null}
          <Pressable
            accessibilityLabel={signingOut ? 'Signing out' : 'Sign out'}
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
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 100,
    padding: designTokens.spacing.lg,
  },
  loadingText: {
    color: designTokens.colors.foreground,
    fontSize: 14,
  },
  heroCard: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
  },
  notificationsCard: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 72,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.md,
  },
  notificationsIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.card,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  notificationsCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
    minWidth: 0,
  },
  notificationsTitle: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 14,
    fontWeight: '700',
  },
  notificationsDescription: {
    color: designTokens.colors.mutedStrong,
    fontSize: 11,
    lineHeight: 16,
  },
  notificationsCount: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryStrong,
    borderRadius: designTokens.radii.control,
    justifyContent: 'center',
    minHeight: 24,
    minWidth: 24,
    paddingHorizontal: designTokens.spacing.xs,
  },
  notificationsCountText: {
    color: designTokens.colors.white,
    fontSize: 11,
    fontWeight: '800',
  },
  identityRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.md,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.pill,
    borderWidth: 2.5,
    height: 74,
    justifyContent: 'center',
    position: 'relative',
    width: 74,
  },
  avatarInitials: {
    color: designTokens.colors.primaryStrong,
    fontSize: 26,
    fontWeight: '800',
  },
  identityCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  displayName: {
    color: designTokens.colors.primaryInk,
    fontSize: 22,
    fontWeight: '800',
  },
  handle: {
    color: designTokens.colors.foreground,
    fontSize: 13,
  },
  visibilityPill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.control,
    flexDirection: 'row',
    gap: designTokens.spacing.xs,
    marginTop: designTokens.spacing.xs,
    paddingHorizontal: designTokens.spacing.sm,
    paddingVertical: designTokens.spacing.xs,
  },
  campusPill: {
    backgroundColor: designTokens.colors.successSurface,
  },
  visibilityText: {
    color: designTokens.colors.primaryDeep,
    fontSize: 11,
    fontWeight: '700',
  },
  campusVisibilityText: {
    color: designTokens.colors.success,
  },
  actionRow: {
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    marginTop: designTokens.spacing.xxs,
  },
  actionButton: {
    flex: 1,
    paddingHorizontal: designTokens.spacing.sm,
  },
  introCard: {
    gap: designTokens.spacing.md,
  },
  bioText: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 15,
    lineHeight: 23,
  },
  pronounText: {
    color: designTokens.colors.mutedStrong,
    fontSize: 13,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
  },
  interestChip: {
    backgroundColor: designTokens.colors.successSurface,
    borderRadius: designTokens.radii.card,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.sm,
  },
  interestChipText: {
    color: designTokens.colors.success,
    fontSize: 12,
    fontWeight: '600',
  },
  mutedText: {
    color: designTokens.colors.mutedStrong,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionIntro: {
    marginBottom: -4,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
  },
  badgeCard: {
    alignItems: 'flex-start',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    flexBasis: '48%',
    flexGrow: 1,
    gap: designTokens.spacing.sm,
    minWidth: 145,
    padding: designTokens.spacing.md,
  },
  badgeCardMint: {
    backgroundColor: designTokens.colors.successSurface,
    borderColor: designTokens.colors.successBorder,
  },
  badgeIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.card,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  badgeIconMint: {
    backgroundColor: designTokens.colors.successSurface,
  },
  badgeTitle: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 13,
    fontWeight: '700',
  },
  badgeDescription: {
    color: designTokens.colors.mutedStrong,
    fontSize: 11,
    lineHeight: 16,
  },
  badgeEmpty: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  errorText: {
    color: designTokens.colors.dangerStrong,
    fontSize: 14,
    lineHeight: 21,
  },
  signOutButton: {
    alignItems: 'center',
    alignSelf: 'center',
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    minWidth: 120,
  },
  signOutText: {
    color: designTokens.colors.foreground,
    fontSize: 14,
    fontWeight: '600',
  },
});
