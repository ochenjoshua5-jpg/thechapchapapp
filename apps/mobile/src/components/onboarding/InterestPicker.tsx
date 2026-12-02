import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { InterestOption, InterestSlug } from '@/src/backend/types';
import { Button } from '@/src/components/Button';
import { OnboardingPage } from '@/src/components/onboarding/OnboardingPage';
import { designTokens } from '@/src/theme/tokens';

type InterestPickerProps = {
  interests: InterestOption[];
  initialSelection: InterestSlug[];
  onContinue: (interestSlugs: InterestSlug[]) => void;
  onBack: () => void;
  onRetryCatalog?: () => void;
  loading?: boolean;
  error?: string | null;
};

export function InterestPicker({
  interests,
  initialSelection,
  onContinue,
  onBack,
  onRetryCatalog,
  loading = false,
  error,
}: InterestPickerProps) {
  const [selected, setSelected] = useState<InterestSlug[]>([...initialSelection]);

  const toggle = (slug: InterestSlug) => {
    setSelected((current) => current.includes(slug)
      ? current.filter((item) => item !== slug)
      : current.length < 5 ? [...current, slug] : current);
  };

  return (
    <OnboardingPage
      continueDisabled={selected.length < 1 || selected.length > 5}
      continueLabel="Continue to privacy →"
      error={error}
      loading={loading}
      onBack={onBack}
      onContinue={() => onContinue(selected)}
      step="interests"
      title="What do you enjoy?"
      description="Pick 1–5 things you enjoy."
    >
      <View style={styles.chips}>
        {interests.map((interest) => {
          const isSelected = selected.includes(interest.slug);
          return (
            <Pressable
              key={interest.slug}
              accessibilityLabel={interest.label}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isSelected, disabled: !isSelected && selected.length >= 5 }}
              disabled={!isSelected && selected.length >= 5}
              onPress={() => toggle(interest.slug)}
              style={({ pressed }) => [styles.chip, isSelected && styles.chipSelected, pressed && styles.pressed]}
            >
              <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                {interest.label}{isSelected ? '  ✓' : ''}
              </Text>
            </Pressable>
          );
        })}
        {interests.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Interests are unavailable right now. Retry before continuing.</Text>
            {onRetryCatalog ? <Button disabled={loading} onPress={onRetryCatalog} variant="secondary">Retry interests</Button> : null}
          </View>
        ) : null}
      </View>
      <View style={styles.note}>
        <Text style={styles.noteTitle}>Your choices stay private by default</Text>
        <Text style={styles.noteCopy}>The next step lets you choose whether any profile details can be shared within your campus.</Text>
      </View>
    </OnboardingPage>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: designTokens.spacing.sm,
  },
  chip: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: 'transparent',
    borderRadius: designTokens.radii.pill,
    borderWidth: 1.5,
    justifyContent: 'center',
    minHeight: designTokens.dimensions.minimumTouchTarget,
    paddingHorizontal: designTokens.spacing.lg,
  },
  chipSelected: {
    backgroundColor: designTokens.verified.colors.primary,
    borderColor: designTokens.verified.colors.primary,
  },
  pressed: {
    opacity: 0.78,
  },
  chipText: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 14,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: designTokens.colors.white,
  },
  emptyState: {
    gap: designTokens.spacing.md,
    width: '100%',
  },
  note: {
    backgroundColor: designTokens.colors.successSurface,
    borderRadius: designTokens.radii.control,
    gap: designTokens.spacing.xs,
    padding: designTokens.spacing.md,
  },
  noteTitle: {
    color: designTokens.colors.success,
    fontSize: 13,
    fontWeight: '700',
  },
  noteCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyText: {
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 20,
  },
});
