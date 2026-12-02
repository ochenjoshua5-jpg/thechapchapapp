import { UserRound } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TextField } from '@/src/components/TextField';
import { OnboardingPage } from '@/src/components/onboarding/OnboardingPage';
import { designTokens } from '@/src/theme/tokens';
import type { OnboardingFields, PronounChoice } from '@/src/onboarding/types';

type ProfileSetupProps = {
  initialDisplayName: string | null;
  initialPronouns: PronounChoice | null;
  initialBio: string | null;
  onContinue: (fields: Pick<OnboardingFields, 'displayName' | 'pronouns' | 'bio'>) => void;
  onBack: () => void;
  loading?: boolean;
  error?: string | null;
};

const PRONOUNS: { value: PronounChoice; label: string }[] = [
  { value: 'he-him', label: 'He/Him' },
  { value: 'she-her', label: 'She/Her' },
  { value: 'they-them', label: 'They/Them' },
];

export function ProfileSetup({
  initialDisplayName,
  initialPronouns,
  initialBio,
  onContinue,
  onBack,
  loading = false,
  error,
}: ProfileSetupProps) {
  const [displayName, setDisplayName] = useState(initialDisplayName ?? '');
  const [pronouns, setPronouns] = useState<PronounChoice | null>(initialPronouns);
  const [bio, setBio] = useState(initialBio ?? '');
  const cleanName = displayName.trim();

  const save = () => {
    if (!cleanName) return;
    onContinue({
      displayName: cleanName,
      pronouns,
      bio,
    });
  };

  return (
    <OnboardingPage
      continueDisabled={!cleanName || cleanName.length > 40}
      continueLabel="Continue to interests →"
      error={error}
      loading={loading}
      onBack={onBack}
      onContinue={save}
      step="profile"
      title="Set up your space"
      description="Choose a display name and details you’re comfortable sharing. Avoid private contact or school ID details."
    >
      <View style={styles.avatarBlock}>
        <View accessible accessibilityLabel="Profile image placeholder" style={styles.avatarPlaceholder}>
          <UserRound color={designTokens.verified.colors.primary} size={34} />
        </View>
        <Text style={styles.avatarNote}>Photo uploads are not available yet.</Text>
      </View>

      <TextField
        accessibilityHint="Required, up to 40 characters"
        autoCapitalize="words"
        label="Display name"
        maxLength={40}
        onChangeText={setDisplayName}
        placeholder="e.g. Ayo"
        returnKeyType="next"
        value={displayName}
      />
      <Text style={styles.helper}>What should people call you? This is not an official name check.</Text>

      <View style={styles.section}>
        <Text style={styles.fieldLabel}>Pronouns · optional</Text>
        <View style={styles.pronouns}>
          {PRONOUNS.map((option) => {
            const selected = pronouns === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => setPronouns(selected ? null : option.value)}
                style={({ pressed }) => [styles.pronoun, selected && styles.pronounSelected, pressed && styles.pressed]}
              >
                <Text style={[styles.pronounText, selected && styles.pronounTextSelected]}>{option.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <TextField
          accessibilityHint="Optional, up to 200 characters"
          label="Short bio · optional"
          maxLength={200}
          multiline
          onChangeText={setBio}
          placeholder="Tell people a little about what you enjoy."
          textAlignVertical="top"
          value={bio}
          style={styles.bioInput}
        />
        <Text accessibilityLabel={`${bio.length} of 200 characters`} style={styles.characterCount}>
          {bio.length}/200
        </Text>
      </View>
    </OnboardingPage>
  );
}

const styles = StyleSheet.create({
  avatarBlock: {
    alignItems: 'center',
    gap: designTokens.spacing.sm,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderColor: designTokens.verified.colors.primary,
    borderRadius: designTokens.radii.pill,
    borderStyle: 'dashed',
    borderWidth: 2,
    height: 108,
    justifyContent: 'center',
    width: 108,
  },
  avatarNote: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
  },
  helper: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    marginTop: -14,
  },
  section: {
    gap: designTokens.spacing.sm,
  },
  fieldLabel: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '600',
  },
  pronouns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
  },
  pronoun: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: 'transparent',
    borderRadius: designTokens.radii.pill,
    borderWidth: 1,
    minHeight: designTokens.dimensions.minimumTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: designTokens.spacing.md,
  },
  pronounSelected: {
    backgroundColor: designTokens.verified.colors.primary,
  },
  pressed: {
    opacity: 0.76,
  },
  pronounText: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    fontWeight: '600',
  },
  pronounTextSelected: {
    color: designTokens.colors.white,
  },
  bioInput: {
    height: 116,
    paddingTop: designTokens.spacing.md,
  },
  characterCount: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    textAlign: 'right',
  },
});
