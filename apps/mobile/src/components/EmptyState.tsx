import { Sparkles, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/src/components/Button';
import { designTokens } from '@/src/theme/tokens';

export type EmptyStateAction = {
  label: string;
  onPress: () => void;
};

export type EmptyStateProps = {
  title: string;
  message: string;
  action?: EmptyStateAction;
  icon?: LucideIcon;
};

export function EmptyState({ title, message, action, icon: Icon = Sparkles }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View accessible={false} style={styles.illustration}>
        <Icon color={designTokens.colors.primary} size={designTokens.dimensions.emptyIllustrationIconSize} strokeWidth={1.8} />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.message}>{message}</Text>
      {action ? (
        <View style={styles.action}>
          <Button accessibilityLabel={action.label} onPress={action.onPress} variant="secondary">
            {action.label}
          </Button>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: designTokens.spacing.xl,
    paddingVertical: designTokens.spacing.xxl,
  },
  illustration: {
    alignItems: 'center',
    backgroundColor: designTokens.colors.primarySoft,
    borderColor: designTokens.colors.primaryBorder,
    borderRadius: designTokens.radii.card,
    borderWidth: 1,
    height: designTokens.dimensions.emptyIllustrationSize,
    justifyContent: 'center',
    marginBottom: designTokens.spacing.lg,
    width: designTokens.dimensions.emptyIllustrationSize,
  },
  title: {
    color: designTokens.colors.foreground,
    fontSize: designTokens.typography.sectionTitle,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: {
    color: designTokens.colors.muted,
    lineHeight: designTokens.dimensions.emptyMessageLineHeight,
    marginTop: designTokens.spacing.sm,
    textAlign: 'center',
  },
  action: {
    marginTop: designTokens.spacing.lg,
    width: '100%',
  },
});
