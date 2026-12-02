import { StyleSheet, Text } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type CampusPillProps = {
  label: string;
};

/** A neutral campus identifier; campus-specific colors are intentionally not guessed. */
export function CampusPill({ label }: CampusPillProps) {
  return (
    <Text accessibilityLabel={label} accessibilityRole="text" style={styles.pill}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: designTokens.colors.surfaceSubtle,
    borderColor: designTokens.colors.border,
    borderRadius: designTokens.radii.pill,
    borderWidth: 1,
    color: designTokens.colors.foreground,
    fontSize: designTokens.typography.pill,
    fontWeight: '500',
    overflow: 'hidden',
    paddingHorizontal: designTokens.spacing.md,
    paddingVertical: designTokens.spacing.xs,
  },
});
