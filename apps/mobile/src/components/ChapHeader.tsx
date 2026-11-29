import { StyleSheet, Text, View } from 'react-native';

import { designTokens } from '@/src/theme/tokens';

export type ChapHeaderProps = {
  title: string;
  subtitle?: string;
};

export function ChapHeader({ title, subtitle }: ChapHeaderProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      <View accessible={false} style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: designTokens.provisional.dimensions.screenInset,
    paddingTop: 12,
  },
  title: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 22,
    fontWeight: '600',
  },
  subtitle: {
    color: designTokens.provisional.colors.mutedForeground,
    marginTop: 4,
  },
  divider: {
    backgroundColor: designTokens.verified.colors.divider,
    height: StyleSheet.hairlineWidth,
    marginTop: 12,
  },
});
