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
    backgroundColor: designTokens.colors.surface,
    paddingHorizontal: designTokens.dimensions.screenInset,
    paddingTop: designTokens.spacing.md,
  },
  title: {
    color: designTokens.colors.foreground,
    fontSize: designTokens.typography.screenTitle,
    fontWeight: '700',
    lineHeight: designTokens.typography.screenTitleLineHeight,
  },
  subtitle: {
    color: designTokens.colors.muted,
    fontSize: designTokens.typography.body,
    lineHeight: designTokens.typography.bodyLineHeight,
    marginTop: designTokens.spacing.xs,
  },
  divider: {
    backgroundColor: designTokens.colors.border,
    height: StyleSheet.hairlineWidth,
    marginTop: designTokens.spacing.md,
  },
});
