import { Bell, ChevronRight, ShieldCheck, Trash2, UserRound } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { BackendMode } from '@/src/backend/types';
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

const visibilityOptions = [
  { value: 'restricted' as const, label: 'Restricted', description: 'Only you can see your account profile here.' },
  { value: 'campus' as const, label: 'Campus only', description: 'A future campus surface may use this preference.' },
];

type SettingsScreenProps = {
  mode: BackendMode;
  hasSession: boolean;
  repository: ProfileRepository;
  onBack: () => void;
  onEditProfile: () => void;
  onDeleteAccount: () => void;
  onSafetyCentre: () => void;
  onNotifications: () => void;
};

export function SettingsScreen({
  mode,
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
      mode={mode}
      onBack={onBack}
      subtitle="Privacy and in-app choices"
      title="Your settings"
      testID="settings-scroll"
    >
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator accessibilityLabel="Loading your settings" color={designTokens.verified.colors.primary} />
          <Text style={styles.mutedText}>Loading your settings…</Text>
        </View>
      ) : error && !profile ? (
        <SurfaceCard>
          <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text>
          <Button onPress={() => void reload()} variant="secondary">Try again</Button>
        </SurfaceCard>
      ) : profile ? (
        <>
          <Pressable accessibilityRole="button" onPress={onEditProfile} style={styles.accountCard}>
            <View style={styles.avatarSmall}><UserRound color="#7049D8" size={21} /></View>
            <View style={styles.accountCopy}>
              <Text style={styles.accountName}>{profile.displayName ?? 'Your profile'}</Text>
              <Text style={styles.accountDetail}>{profile.campusSlug ? campusLabel(profile.campusSlug) : 'Add your campus in Edit profile'}</Text>
            </View>
            <ChevronRight color="#8A8493" size={20} />
          </Pressable>

          <SectionHeading title="Privacy" detail="Your space starts restricted. Choose what you are comfortable sharing." />
          <SurfaceCard style={styles.sectionCard}>
            <View style={styles.sectionIntro}>
              <View style={styles.sectionIcon}><ShieldCheck color="#6944CE" size={18} /></View>
              <View style={styles.sectionCopy}>
                <Text style={styles.cardTitle}>Profile visibility</Text>
                <Text style={styles.mutedText}>This prototype does not have a public profile browser.</Text>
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
              description="Keep your campus name hidden from a future profile card."
              disabled={saving}
              onChange={(showCampus) => void change({ showCampus })}
              title="Show my campus"
              value={profile.showCampus}
            />
            <PreferenceSwitch
              description="Keep your selected interests off a future profile card."
              disabled={saving}
              onChange={(showInterests) => void change({ showInterests })}
              title="Show my interests"
              value={profile.showInterests}
            />
            <PrivateNote>
              Online presence and profile-view tracking are not part of this app. No visitor list is collected.
            </PrivateNote>
          </SurfaceCard>

          <Pressable accessibilityRole="button" onPress={onSafetyCentre} style={styles.safetyRow}>
            <View style={styles.sectionIcon}><ShieldCheck color="#6944CE" size={18} /></View>
            <View style={styles.sectionCopy}>
              <Text style={styles.cardTitle}>Safety Centre</Text>
              <Text style={styles.mutedText}>Manage report status and blocked people.</Text>
            </View>
            <ChevronRight color="#8A8493" size={20} />
          </Pressable>

          <SectionHeading title="In-app notifications" detail="Optional preferences only; this build has no background delivery." />
          <SurfaceCard style={styles.sectionCard}>
            <View style={styles.sectionIntro}>
              <View style={[styles.sectionIcon, styles.bellIcon]}><Bell color="#5B4A92" size={17} /></View>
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
            <Text style={styles.deliveryNote}>No push, SMS, or email notification service is installed. These switches do not start background delivery.</Text>
          </SurfaceCard>
          <Pressable accessibilityRole="button" onPress={onNotifications} style={styles.safetyRow} testID="open-notices">
            <View style={[styles.sectionIcon, styles.bellIcon]}><Bell color="#5B4A92" size={17} /></View>
            <View style={styles.sectionCopy}>
              <Text style={styles.cardTitle}>What’s new</Text>
              <Text style={styles.mutedText}>Open the private in-app notice list. Synthetic notices are local-demo-only.</Text>
            </View>
            <ChevronRight color="#8A8493" size={20} />
          </Pressable>

          {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
          <Button onPress={onEditProfile} variant="secondary">Edit profile details</Button>
          <Pressable accessibilityRole="button" onPress={onDeleteAccount} style={styles.deleteRow}>
            <Trash2 color="#AA3451" size={19} />
            <Text style={styles.deleteText}>Delete account</Text>
            <ChevronRight color="#AA3451" size={19} />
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
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    flexDirection: 'row',
    gap: 12,
    padding: 18,
  },
  accountCard: {
    alignItems: 'center',
    backgroundColor: '#F3F0FA',
    borderColor: '#EAE5F2',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 84,
    padding: 14,
  },
  avatarSmall: {
    alignItems: 'center',
    backgroundColor: '#EAE0FF',
    borderColor: '#8C6DE2',
    borderRadius: 25,
    borderWidth: 2,
    height: 50,
    justifyContent: 'center',
    width: 50,
  },
  accountCopy: {
    flex: 1,
    gap: 3,
  },
  accountName: {
    color: '#211D2A',
    fontSize: 15,
    fontWeight: '700',
  },
  accountDetail: {
    color: '#777280',
    fontSize: 12,
  },
  sectionCard: {
    gap: 12,
  },
  safetyRow: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#EAE6F3',
    borderRadius: 17,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 11,
    minHeight: 70,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  sectionIntro: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 10,
  },
  sectionIcon: {
    alignItems: 'center',
    backgroundColor: '#ECE5FF',
    borderRadius: 17,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  bellIcon: {
    backgroundColor: '#F0EBFB',
  },
  sectionCopy: {
    flex: 1,
    gap: 3,
    paddingTop: 2,
  },
  cardTitle: {
    color: '#26222F',
    fontSize: 14,
    fontWeight: '700',
  },
  mutedText: {
    color: '#716F7B',
    fontSize: 12,
    lineHeight: 17,
  },
  choiceList: {
    gap: 8,
  },
  deliveryNote: {
    color: '#706A7B',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 2,
  },
  errorText: {
    color: '#7B2430',
    fontSize: 13,
    lineHeight: 20,
  },
  deleteRow: {
    alignItems: 'center',
    backgroundColor: '#FBEFF2',
    borderColor: '#F3DCE2',
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 56,
    paddingHorizontal: 15,
  },
  deleteText: {
    color: '#8D2441',
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  footer: {
    color: '#797582',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
