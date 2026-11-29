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
};

export function EmptyState({ title, message, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <Text style={styles.message}>{message}</Text>
      {action ? (
        <View style={styles.action}>
          <Button onPress={action.onPress} variant="secondary">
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
    paddingHorizontal: designTokens.provisional.dimensions.screenInset,
  },
  title: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 20,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: {
    color: designTokens.provisional.colors.mutedForeground,
    marginTop: 8,
    textAlign: 'center',
  },
  action: {
    marginTop: designTokens.provisional.dimensions.contentGap,
    width: '100%',
  },
});
