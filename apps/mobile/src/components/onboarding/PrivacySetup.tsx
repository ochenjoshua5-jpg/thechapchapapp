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
    description: 'Your profile stays restricted and is not included in a public profile DTO.',
  },
  {
    value: 'campus',
    title: 'Campus community',
    description: 'A future campus-only profile may include your display name, bio, pronouns, campus, and selected interests.',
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
        <Text style={styles.safetyCopy}>No location sharing. No online-status setting. No public profile search is enabled in this prototype.</Text>
      </View>
    </OnboardingPage>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: 12,
  },
  card: {
    alignItems: 'center',
    backgroundColor: '#FBFAFE',
    borderColor: '#E8E5F0',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    minHeight: 104,
    padding: 16,
  },
  cardSelected: {
    backgroundColor: '#F4F0FF',
    borderColor: designTokens.verified.colors.primary,
    borderWidth: 2,
  },
  pressed: {
    opacity: 0.78,
  },
  copy: {
    flex: 1,
    gap: 7,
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
    borderColor: '#C8C4D2',
    borderRadius: 12,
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
    backgroundColor: '#FFFFFF',
    borderRadius: 4,
    height: 8,
    width: 8,
  },
  safetyNote: {
    alignItems: 'flex-start',
    backgroundColor: '#F0FBF8',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 9,
    padding: 14,
  },
  safetyIcon: {
    color: '#087F74',
    fontSize: 16,
    fontWeight: '800',
  },
  safetyCopy: {
    color: '#24675E',
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
});
