import { Check, UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { CampusSlug, InterestSlug } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { TextField } from '@/src/components/TextField';
import { ChoiceButton, InterestOption, SectionHeading, SurfaceCard } from '@/src/components/profile/ProfilePrimitives';
import { ProfileScreenFrame } from '@/src/components/profile/ProfileScreenFrame';
import { ProfileFailure } from '@/src/profile/errors';
import { useMyProfile } from '@/src/profile/useMyProfile';
import type { ProfileRepository } from '@/src/profile/types';
import type { PronounChoice } from '@/src/onboarding/types';
import { designTokens } from '@/src/theme/tokens';

const campuses: { slug: CampusSlug; label: string }[] = [
  { slug: 'bweyogerere', label: 'Bweyogerere' },
  { slug: 'namugongo', label: 'Namugongo' },
  { slug: 'lugazi', label: 'Lugazi' },
];

const interests: { slug: InterestSlug; label: string }[] = [
  { slug: 'reading', label: 'Reading' },
  { slug: 'music', label: 'Music' },
  { slug: 'football', label: 'Football' },
  { slug: 'art', label: 'Art' },
  { slug: 'coding', label: 'Coding' },
  { slug: 'environment', label: 'Environment' },
  { slug: 'study-skills', label: 'Study skills' },
  { slug: 'board-games', label: 'Board games' },
];

const pronouns: { value: PronounChoice | null; label: string }[] = [
  { value: 'he-him', label: 'He / Him' },
  { value: 'she-her', label: 'She / Her' },
  { value: 'they-them', label: 'They / Them' },
  { value: null, label: 'Skip for now' },
];

type DraftProfile = {
  displayName: string;
  campusSlug: CampusSlug | null;
  pronouns: PronounChoice | null;
  bio: string;
  interestSlugs: InterestSlug[];
};

type EditProfileScreenProps = {
  mode: 'demo' | 'supabase' | 'local-supabase' | 'unavailable';
  hasSession: boolean;
  repository: ProfileRepository;
  onBack: () => void;
};

export function EditProfileScreen({ mode, hasSession, repository, onBack }: EditProfileScreenProps) {
  const { profile, loading, saving, error, reload, update } = useMyProfile(repository, hasSession);
  const [draftOverride, setDraftOverride] = useState<DraftProfile | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const profileDraft = profile ? {
    displayName: profile.displayName ?? '',
    campusSlug: profile.campusSlug,
    pronouns: profile.pronouns,
    bio: profile.bio ?? '',
    interestSlugs: [...profile.interestSlugs],
  } : null;
  const draft = profileDraft ? draftOverride ?? profileDraft : null;

  const patchDraft = (fields: Partial<DraftProfile>) => {
    if (!draft) return;
    setDraftOverride((current) => ({ ...(current ?? draft), ...fields }));
  };

  const toggleInterest = (slug: InterestSlug) => {
    if (!draft) return;
    setDraftOverride((current) => {
      const base = current ?? draft;
      const selected = base.interestSlugs.includes(slug);
      return {
        ...base,
        interestSlugs: selected
          ? base.interestSlugs.filter((interest) => interest !== slug)
          : [...base.interestSlugs, slug],
      };
    });
  };

  const save = async () => {
    if (!draft) return;
    setSaveError(null);
    setSaveMessage(null);
    try {
      await update({
        displayName: draft.displayName,
        ...(draft.campusSlug ? { campusSlug: draft.campusSlug } : {}),
        pronouns: draft.pronouns,
        bio: draft.bio.trim() ? draft.bio.trim() : null,
        interestSlugs: draft.interestSlugs,
      });
      setDraftOverride(null);
      setSaveMessage('Your space is updated.');
    } catch (caught) {
      setSaveError(caught instanceof ProfileFailure
        ? caught.message
        : 'Your changes could not be saved. Check your connection and try again.');
    }
  };

  const visibleError = saveError ?? error;

  return (
    <ProfileScreenFrame
      headerAction={{ label: 'Save', onPress: () => void save(), disabled: loading || !draft, loading: saving }}
      mode={mode}
      onBack={onBack}
      subtitle="Keep the details that feel like you"
      title="Edit your space"
      testID="edit-profile-scroll"
    >
      {loading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator accessibilityLabel="Loading profile" color={designTokens.verified.colors.primary} />
          <Text style={styles.mutedText}>Loading your profile…</Text>
        </View>
      ) : visibleError && !profile ? (
        <SurfaceCard>
          <Text accessibilityRole="alert" style={styles.errorText}>{visibleError}</Text>
          <Button onPress={() => void reload()} variant="secondary">Try again</Button>
        </SurfaceCard>
      ) : draft ? (
        <>
          <SurfaceCard style={styles.avatarCard}>
            <View style={styles.avatar}>
              {draft.displayName ? <Text style={styles.initial}>{draft.displayName.trim().slice(0, 1).toUpperCase()}</Text> : <UserRound color="#7049D8" size={32} />}
            </View>
            <View style={styles.avatarCopy}>
              <Text style={styles.avatarTitle}>A simple avatar, just for this prototype</Text>
              <Text style={styles.mutedText}>Photo uploads are not enabled.</Text>
            </View>
          </SurfaceCard>

          <SurfaceCard style={styles.formCard}>
            <TextField
              label="Display name"
              maxLength={40}
              onChangeText={(displayName) => patchDraft({ displayName })}
              placeholder="What should people call you?"
              value={draft.displayName}
            />
            <Text style={styles.fieldHint}>Use a name you feel comfortable showing in your ChapChap space.</Text>
          </SurfaceCard>

          <SurfaceCard>
            <SectionHeading title="Your campus" detail="Choose from the sample campuses in this prototype." />
            <View style={styles.campusList}>
              {campuses.map((campus) => (
                <ChoiceButton
                  key={campus.slug}
                  description="Sample campus"
                  label={campus.label}
                  onPress={() => patchDraft({ campusSlug: campus.slug })}
                  selected={draft.campusSlug === campus.slug}
                />
              ))}
            </View>
          </SurfaceCard>

          <SurfaceCard>
            <SectionHeading title="Pronouns" detail="Optional — choose what feels right, or skip." />
            <View style={styles.pronounWrap}>
              {pronouns.map((choice) => {
                const selected = draft.pronouns === choice.value;
                return (
                  <Pressable
                    accessibilityLabel={choice.label}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    key={choice.label}
                    onPress={() => patchDraft({ pronouns: choice.value })}
                    style={[styles.pronounChip, selected && styles.pronounChipSelected]}
                  >
                    {selected ? <Check color="#7049D8" size={14} /> : null}
                    <Text style={[styles.pronounText, selected && styles.pronounTextSelected]}>{choice.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </SurfaceCard>

          <SurfaceCard>
            <SectionHeading title="Your short intro" detail="Up to 200 characters. Keep personal details private." />
            <TextField
              accessibilityHint={`${draft.bio.length} of 200 characters`}
              label="Bio"
              maxLength={200}
              multiline
              onChangeText={(bio) => patchDraft({ bio })}
              placeholder="A few words about what you enjoy…"
              textAlignVertical="top"
              value={draft.bio}
              style={styles.bioInput}
            />
            <Text style={styles.counter}>{draft.bio.length}/200</Text>
          </SurfaceCard>

          <SurfaceCard>
            <SectionHeading
              title={`Interests · ${draft.interestSlugs.length}/8`}
              detail="Pick the topics you enjoy. No scores or popularity ranking."
            />
            <View style={styles.interestWrap}>
              {interests.map((interest) => (
                <InterestOption
                  key={interest.slug}
                  label={interest.label}
                  onPress={() => toggleInterest(interest.slug)}
                  selected={draft.interestSlugs.includes(interest.slug)}
                />
              ))}
            </View>
          </SurfaceCard>

          {visibleError ? <Text accessibilityRole="alert" style={styles.errorText}>{visibleError}</Text> : null}
          {saveMessage ? <Text accessibilityLiveRegion="polite" style={styles.successText}>{saveMessage}</Text> : null}
          <Button loading={saving} onPress={() => void save()} testID="save-profile">
            Save changes
          </Button>
          <Text style={styles.footer}>Your profile fields are private by default. Visibility and in-app preferences are in Settings.</Text>
        </>
      ) : null}
    </ProfileScreenFrame>
  );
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
  avatarCard: {
    alignItems: 'center',
    backgroundColor: '#F3EEFF',
    borderColor: '#E7DDFF',
    flexDirection: 'row',
    gap: 14,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderColor: '#9A79F4',
    borderRadius: 48,
    borderWidth: 2,
    height: 78,
    justifyContent: 'center',
    width: 78,
  },
  initial: {
    color: '#7049D8',
    fontSize: 28,
    fontWeight: '800',
  },
  avatarCopy: {
    flex: 1,
    gap: 4,
  },
  avatarTitle: {
    color: '#2B2638',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  formCard: {
    gap: 7,
  },
  fieldHint: {
    color: '#756F80',
    fontSize: 12,
    lineHeight: 17,
  },
  campusList: {
    gap: 8,
  },
  pronounWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pronounChip: {
    alignItems: 'center',
    backgroundColor: '#F7F5FB',
    borderColor: '#ECE8F2',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 13,
  },
  pronounChipSelected: {
    backgroundColor: '#EBE3FF',
    borderColor: '#A78CF2',
  },
  pronounText: {
    color: '#393443',
    fontSize: 13,
    fontWeight: '600',
  },
  pronounTextSelected: {
    color: '#5F3EBB',
  },
  bioInput: {
    minHeight: 130,
    paddingTop: 12,
  },
  counter: {
    alignSelf: 'flex-end',
    color: '#827D8C',
    fontSize: 11,
    marginTop: -9,
  },
  interestWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  errorText: {
    color: '#7B2430',
    fontSize: 13,
    lineHeight: 20,
  },
  successText: {
    color: '#236D5A',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  footer: {
    color: '#716F7B',
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  mutedText: {
    color: '#716F7B',
    fontSize: 12,
    lineHeight: 17,
  },
});
