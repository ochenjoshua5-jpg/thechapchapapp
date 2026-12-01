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
  bweyogerere: { background: '#EAE5FF', foreground: '#6748E8', monogram: 'B' },
  namugongo: { background: '#FCE8EE', foreground: '#B84366', monogram: 'N' },
  lugazi: { background: '#DDF8F2', foreground: '#087F74', monogram: 'L' },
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
      description="Choose one of the sample campuses. No student ID or school records are requested."
    >
      <View accessibilityLabel="Choose a campus" style={styles.options}>
        {campuses.map((campus) => {
          const accent = CAMPUS_ACCENTS[campus.slug];
          const isSelected = selected === campus.slug;
          return (
            <Pressable
              key={campus.slug}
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
                <Text style={styles.note}>Sample campus</Text>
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
    gap: 12,
  },
  card: {
    alignItems: 'center',
    backgroundColor: '#FBFAFE',
    borderColor: '#E8E5F0',
    borderRadius: 20,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    minHeight: 94,
    padding: 14,
  },
  cardSelected: {
    backgroundColor: '#F4F0FF',
    borderColor: designTokens.verified.colors.primary,
    borderWidth: 2,
  },
  pressed: {
    opacity: 0.78,
  },
  monogram: {
    alignItems: 'center',
    borderRadius: 16,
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
    gap: 5,
  },
  name: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 18,
    fontWeight: '700',
  },
  note: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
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
  syntheticNote: {
    backgroundColor: '#F3F8F7',
    borderRadius: 14,
    gap: 4,
    padding: 14,
  },
  syntheticTitle: {
    color: '#087F74',
    fontSize: 13,
    fontWeight: '700',
  },
  syntheticCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 19,
  },
  emptyState: {
    gap: 12,
  },
  emptyText: {
    color: designTokens.provisional.colors.mutedForeground,
    lineHeight: 20,
    textAlign: 'center',
  },
});
