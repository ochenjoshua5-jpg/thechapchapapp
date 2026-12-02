import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { OnboardingPage } from '@/src/components/onboarding/OnboardingPage';
import type { CampusOption, CampusSlug } from '@/src/backend/types';
import { designTokens } from '@/src/theme/tokens';

type CampusSelectProps = {
  campuses: CampusOption[];
  selectedCampus: CampusSlug | null;
  onContinue: (campus: CampusSlug) => void;
  onBack?: () => void;
  onRetryCatalog?: () => void;
  loading?: boolean;
  error?: string | null;
};

const CAMPUS_ACCENTS: Record<CampusSlug, { background: string; foreground: string; monogram: string }> = {
  bweyogerere: { ...designTokens.community.campuses.bweyogerere, monogram: 'B' },
  namugongo: { ...designTokens.community.campuses.namugongo, monogram: 'N' },
  lugazi: { ...designTokens.community.campuses.lugazi, monogram: 'L' },
};

export function CampusSelect({ campuses, selectedCampus, onContinue, onBack, onRetryCatalog, loading = false, error }: CampusSelectProps) {
  const [selected, setSelected] = useState<CampusSlug | null>(selectedCampus);

  return (
    <OnboardingPage
      continueDisabled={!selected || campuses.length === 0}
      continueLabel="Continue to age & consent →"
      error={error}
      loading={loading}
      onBack={onBack}
      onContinue={() => {
        if (selected) onContinue(selected);
      }}
      step="campus"
      title="Which campus feels like yours?"
      description="Choose the campus you identify with."
    >
      <View accessibilityLabel="Choose a campus" style={styles.options}>
        {campuses.map((campus) => {
          const accent = CAMPUS_ACCENTS[campus.slug];
          const isSelected = selected === campus.slug;
          return (
            <Pressable
              key={campus.slug}
              accessibilityLabel={campus.label}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              onPress={() => setSelected(campus.slug)}
              style={({ pressed }) => [styles.card, isSelected && styles.cardSelected, pressed && styles.pressed]}
              testID={`campus-${campus.slug}`}
            >
              <View style={[styles.monogram, { backgroundColor: accent.background }]}>
                <Text style={[styles.monogramText, { color: accent.foreground }]}>{accent.monogram}</Text>
              </View>
              <View style={styles.copy}>
                <Text style={styles.name}>{campus.label}</Text>
              </View>
              <View style={[styles.radio, isSelected && styles.radioSelected]}>
                {isSelected ? <View style={styles.radioDot} /> : null}
              </View>
            </Pressable>
          );
        })}
        {campuses.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Campus choices are loading or unavailable. Retry before continuing.</Text>
            {onRetryCatalog ? <Button disabled={loading} onPress={onRetryCatalog} variant="secondary">Retry campus options</Button> : null}
          </View>
        ) : null}
      </View>
      <View style={styles.syntheticNote}>
        <Text style={styles.syntheticTitle}>Prototype only</Text>
        <Text style={styles.syntheticCopy}>This is a sample choice only. Selecting a campus does not verify school membership or grant real student access.</Text>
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
    minHeight: 94,
    padding: designTokens.spacing.md,
  },
  cardSelected: {
    backgroundColor: designTokens.colors.primaryWash,
    borderColor: designTokens.verified.colors.primary,
    borderWidth: 2,
  },
  pressed: {
    opacity: 0.78,
  },
  monogram: {
    alignItems: 'center',
    borderRadius: designTokens.radii.card,
    height: 58,
    justifyContent: 'center',
    width: 58,
  },
  monogramText: {
    fontSize: 24,
    fontWeight: '800',
  },
  copy: {
    flex: 1,
    gap: designTokens.spacing.xs,
  },
  name: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '700',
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
  verificationNote: {
    backgroundColor: designTokens.colors.surfaceSubtle,
    borderRadius: designTokens.radii.control,
    padding: designTokens.spacing.md,
  },
  verificationCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
  syntheticNote: {
    backgroundColor: designTokens.colors.successSurface,
    borderRadius: designTokens.radii.control,
    gap: designTokens.spacing.xs,
    padding: 14,
  },
  syntheticTitle: {
    color: designTokens.colors.successStrong,
    fontSize: 13,
    fontWeight: '700',
  },
  syntheticCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyState: {
    gap: designTokens.spacing.md,
  },
  emptyText: {
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 20,
    textAlign: 'center',
  },
});
