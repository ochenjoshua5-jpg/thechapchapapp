import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { OnboardingPage } from '@/src/components/onboarding/OnboardingPage';
import type { ProfileVisibility } from '@/src/onboarding/types';
import { designTokens } from '@/src/theme/tokens';

type PrivacySetupProps = {
  initialVisibility: ProfileVisibility;
  onContinue: (visibility: ProfileVisibility) => void;
  onBack: () => void;
  loading?: boolean;
  error?: string | null;
};

const VISIBILITY_OPTIONS: { value: ProfileVisibility; title: string; description: string }[] = [
  {
    value: 'restricted',
    title: 'Only you · recommended',
    description: 'Your profile is private and cannot be found by other people.',
  },
  {
    value: 'campus',
    title: 'Campus community',
    description: 'This preference is saved, but campus profile search is not available yet.',
  },
];

export function PrivacySetup({ initialVisibility, onContinue, onBack, loading = false, error }: PrivacySetupProps) {
  const [visibility, setVisibility] = useState<ProfileVisibility>(initialVisibility);

  return (
    <OnboardingPage
      continueLabel="Review and finish →"
      error={error}
      loading={loading}
      onBack={onBack}
      onContinue={() => onContinue(visibility)}
      step="privacy"
      title="Choose your privacy"
      description="You are in control. Profile visibility is restricted by default, and you can choose to keep it that way."
    >
      <View style={styles.options}>
        {VISIBILITY_OPTIONS.map((option) => {
          const selected = visibility === option.value;
          return (
            <Pressable
              key={option.value}
              accessibilityLabel={option.title}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => setVisibility(option.value)}
              style={({ pressed }) => [styles.card, selected && styles.cardSelected, pressed && styles.pressed]}
            >
              <View style={styles.copy}>
                <Text style={styles.title}>{option.title}</Text>
                <Text style={styles.description}>{option.description}</Text>
              </View>
              <View style={[styles.radio, selected && styles.radioSelected]}>
                {selected ? <View style={styles.radioDot} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.safetyNote}>
        <Text style={styles.safetyIcon}>✓</Text>
        <Text style={styles.safetyCopy}>Your location is not shared. Online status and public profile search are not available.</Text>
      </View>
    </OnboardingPage>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: designTokens.spacing.md,
  },
  card: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.colors.borderSubtle,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 104,
    padding: designTokens.spacing.lg,
  },
  cardSelected: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.verified.colors.primary,
    borderWidth: 2,
  },
  pressed: {
    opacity: 0.78,
  },
  copy: {
    flex: 1,
    gap: designTokens.spacing.sm,
  },
  title: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 16,
    fontWeight: '700',
  },
  description: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
  radio: {
    alignItems: 'center',
    borderColor: designTokens.colors.border,
    borderRadius: designTokens.radii.control,
    borderWidth: 2,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  radioSelected: {
    backgroundColor: designTokens.verified.colors.primary,
    borderColor: designTokens.verified.colors.primary,
  },
  radioDot: {
    backgroundColor: designTokens.colors.surface,
    borderRadius: designTokens.radii.small,
    height: 8,
    width: 8,
  },
  safetyNote: {
    alignItems: 'flex-start',
    backgroundColor: designTokens.colors.successSurface,
    borderRadius: designTokens.radii.control,
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
    padding: designTokens.spacing.md,
  },
  safetyIcon: {
    color: designTokens.colors.success,
    fontSize: 16,
    fontWeight: '800',
  },
  safetyCopy: {
    color: designTokens.colors.success,
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
});
