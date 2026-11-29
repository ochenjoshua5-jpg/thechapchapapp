import { StyleSheet, Text } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type CampusPillProps = {
  label: string;
};

/** A neutral campus identifier; campus-specific colors are intentionally not guessed. */
export function CampusPill({ label }: CampusPillProps) {
  return (
    <Text accessibilityRole="text" style={styles.pill}>
      {label}
    </Text>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: designTokens.verified.colors.inputDefault,
    borderRadius: designTokens.verified.dimensions.pillRadius,
    color: designTokens.provisional.colors.foreground,
    overflow: 'hidden',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
