import { Bell, ChevronRight, ShieldCheck, Trash2, UserRound } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SAFETY_CONTACT_EMAIL } from '@/src/safety/contactEmail';

import { Button } from '@/src/components/Button';
import {
  ChoiceButton,
  PreferenceSwitch,
  PrivateNote,
  SectionHeading,
  SurfaceCard,
} from '@/src/components/profile/ProfilePrimitives';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { useMyProfile } from '@/src/profile/useMyProfile';
import type { ProfileRepository } from '@/src/profile/types';
import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

const visibilityOptions = [
  { value: 'restricted' as const, label: 'Restricted', description: 'Only you can see your account profile here.' },
  { value: 'campus' as const, label: 'Campus only', description: 'Your campus visibility preference is saved; profiles are not currently searchable.' },
];

type SettingsScreenProps = {
  hasSession: boolean;
  repository: ProfileRepository;
  onBack: () => void;
  onEditProfile: () => void;
  onDeleteAccount: () => void;
  onSafetyCentre: () => void;
  onNotifications: () => void;
};

export function SettingsScreen({
  hasSession,
  repository,
  onBack,
  onEditProfile,
  onDeleteAccount,
  onSafetyCentre,
  onNotifications,
}: SettingsScreenProps) {
  const { profile, loading, saving, error, reload, update } = useMyProfile(repository, hasSession);

  const change = async (fields: Parameters<typeof update>[0]) => {
    try {
      await update(fields);
    } catch {
      // The hook keeps a safe, user-facing error message for the card below.
    }
  };

  return (
    <ProfileScreenFrame
      onBack={onBack}
      subtitle="Privacy and in-app choices"
      title="Your settings"
      testID="settings-scroll"
    >
      {loading ? (
        <View style={styles.loadingRow}>
          <LoadingIndicator accessibilityLabel="Loading your settings" color={designTokens.verified.colors.primary} />
          <Text style={styles.mutedText}>Loading your settings…</Text>
        </View>
      ) : error && !profile ? (
        <SurfaceCard>
          <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
          <Button onPress={() => void reload()} variant="secondary">Try again</Button>
        </SurfaceCard>
      ) : profile ? (
        <>
          <Pressable accessibilityLabel={`Edit profile for ${profile.displayName ?? 'your account'}`} accessibilityRole="button" onPress={onEditProfile} style={styles.accountCard}>
            <View style={styles.avatarSmall}><UserRound color={designTokens.colors.primaryStrong} size={21} /></View>
            <View style={styles.accountCopy}>
              <Text style={styles.accountName}>{profile.displayName ?? 'Your profile'}</Text>
              <Text style={styles.accountDetail}>{profile.campusSlug ? campusLabel(profile.campusSlug) : 'Add your campus in Edit profile'}</Text>
            </View>
            <ChevronRight color={designTokens.colors.mutedStrong} size={20} />
          </Pressable>

          <SectionHeading title="Privacy" detail="Your space starts restricted. Choose what you are comfortable sharing." />
          <SurfaceCard style={styles.sectionCard}>
            <View style={styles.sectionIntro}>
              <View style={styles.sectionIcon}><ShieldCheck color={designTokens.colors.primaryStrong} size={18} /></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.cardTitle}>Profile visibility</Text>
                <Text style={styles.mutedText}>Public profile browsing is not available yet.</Text>
              </View>
            </View>
            <View style={styles.choiceList}>
              {visibilityOptions.map((option) => (
                <ChoiceButton
                  key={option.value}
                  description={option.description}
                  label={option.label}
                  disabled={saving}
                  onPress={() => void change({ profileVisibility: option.value })}
                  selected={profile.profileVisibility === option.value}
                />
              ))}
            </View>
            <PreferenceSwitch
              description="Save whether your campus can be shown on a profile."
              disabled={saving}
              onChange={(showCampus) => void change({ showCampus })}
              title="Show my campus"
              value={profile.showCampus}
            />
            <PreferenceSwitch
              description="Save whether your selected interests can be shown on a profile."
              disabled={saving}
              onChange={(showInterests) => void change({ showInterests })}
              title="Show my interests"
              value={profile.showInterests}
            />
            <PrivateNote>
              Online presence and profile-view tracking are not part of this app. No visitor list is collected.
            </PrivateNote>
          </SurfaceCard>

          <Pressable accessibilityLabel="Open Safety Centre" accessibilityRole="button" onPress={onSafetyCentre} style={styles.safetyRow}>
            <View style={styles.sectionIcon}><ShieldCheck color={designTokens.colors.primaryStrong} size={18} /></View>
            <View style={styles.sectionCopy}>
              <Text style={styles.cardTitle}>Safety Centre</Text>
              <Text style={styles.mutedText}>Manage report status and blocked people.</Text>
            </View>
            <ChevronRight color={designTokens.colors.mutedStrong} size={20} />
          </Pressable>
          <View accessibilityLabel="Safety contact" style={styles.safetyContact} testID="settings-safety-contact">
            <Text style={styles.mutedText}>
              {SAFETY_CONTACT_EMAIL ? `Safety contact: ${SAFETY_CONTACT_EMAIL}` : 'A safety contact email has not been configured yet. Use the Safety Centre to report content.'}
            </Text>
          </View>

          <SectionHeading title="In-app notifications" detail="Choose the in-app updates you would like to receive. Background delivery is not available." />
          <SurfaceCard style={styles.sectionCard}>
            <View style={styles.sectionIntro}>
              <View style={[styles.sectionIcon, styles.bellIcon]}><Bell color={designTokens.colors.primaryDeep} size={17} /></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.cardTitle}>Choose what you would like in the app</Text>
                <Text style={styles.mutedText}>Preferences are saved privately to your account.</Text>
              </View>
            </View>
            <PreferenceSwitch
              description="Optional campus notices displayed inside ChapChap when connected."
              disabled={saving}
              onChange={(campusUpdates) => void change({ inAppNotifications: { campusUpdates } })}
              title="Campus updates"
              value={profile.inAppNotifications.campusUpdates}
            />
            <PreferenceSwitch
              description="Optional reminders shown inside the app when connected."
              disabled={saving}
              onChange={(profileTips) => void change({ inAppNotifications: { profileTips } })}
              title="Profile tips"
              value={profile.inAppNotifications.profileTips}
            />
            <Text style={styles.deliveryNote}>These preferences are saved, but push, SMS, and email notifications are not available.</Text>
          </SurfaceCard>
          <Pressable accessibilityRole="button" onPress={onNotifications} style={styles.safetyRow} testID="open-notices">
            <View style={[styles.sectionIcon, styles.bellIcon]}><Bell color={designTokens.colors.primaryDeep} size={17} /></View>
            <View style={styles.sectionCopy}>
              <Text style={styles.cardTitle}>What’s new</Text>
              <Text style={styles.mutedText}>Open your private notices saved on this device.</Text>
            </View>
            <ChevronRight color={designTokens.colors.mutedStrong} size={20} />
          </Pressable>

          {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
          <Button onPress={onEditProfile} variant="secondary">Edit profile details</Button>
          <Pressable accessibilityLabel="Delete account" accessibilityRole="button" onPress={onDeleteAccount} style={styles.deleteRow}>
            <Trash2 color={designTokens.colors.dangerStrong} size={19} />
            <Text style={styles.deleteText}>Delete account</Text>
            <ChevronRight color={designTokens.colors.dangerStrong} size={19} />
          </Pressable>
          <Text style={styles.footer}>Changing a preference updates only your own profile settings.</Text>
        </>
      ) : null}
    </ProfileScreenFrame>
  );
}

function campusLabel(slug: 'bweyogerere' | 'namugongo' | 'lugazi'): string {
  if (slug === 'bweyogerere') return 'Bweyogerere';
  if (slug === 'namugongo') return 'Namugongo';
  return 'Lugazi';
}

const styles = StyleSheet.create({
  loadingRow: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderRadius: designTokens.radii.card,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    padding: designTokens.spacing.lg,
  },
  accountCard: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 84,
    padding: designTokens.spacing.md,
  },
  avatarSmall: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.large,
    borderWidth: 2,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  accountCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  accountName: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 15,
    fontWeight: '700',
  },
  accountDetail: {
    color: designTokens.colors.mutedStrong,
    fontSize: 12,
  },
  sectionCard: {
    gap: designTokens.spacing.md,
  },
  safetyContact: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  safetyRow: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.surface,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 70,
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.md,
  },
  sectionIntro: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  sectionIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.card,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  bellIcon: {
    backgroundColor: designTokens.colors.primarySoft,
  },
  sectionCopy: {
    flex: 1,
    gap: designTokens.spacing.xs,
    paddingTop: designTokens.spacing.xxs,
  },
  cardTitle: {
    color: designTokens.colors.foregroundStrong,
    fontSize: 14,
    fontWeight: '700',
  },
  mutedText: {
    color: designTokens.colors.mutedStrong,
    fontSize: 12,
    lineHeight: 17,
  },
  choiceList: {
    gap: designTokens.spacing.sm,
  },
  deliveryNote: {
    color: designTokens.colors.mutedStrong,
    fontSize: 11,
    lineHeight: 17,
    marginTop: designTokens.spacing.xxs,
  },
  errorText: {
    color: designTokens.colors.dangerStrong,
    fontSize: 13,
    lineHeight: 20,
  },
  deleteRow: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.colors.dangerBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    minHeight: 56,
    paddingHorizontal: designTokens.spacing.lg,
  },
  deleteText: {
    color: designTokens.colors.dangerStrong,
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    color: designTokens.colors.mutedStrong,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
