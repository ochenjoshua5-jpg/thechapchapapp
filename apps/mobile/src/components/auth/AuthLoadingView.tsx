import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { designTokens } from '@/src/theme/tokens';
import { LoadingIndicator } from '@/src/components/LoadingIndicator';

export function AuthLoadingView() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View accessible accessibilityLabel="Restoring your saved session" style={styles.container}>
        <LoadingIndicator accessibilityLabel="Loading" color={designTokens.verified.colors.primary} size="large" />
        <Text accessibilityRole="text" style={styles.label}>Restoring your saved session…</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: designTokens.provisional.colors.authCanvas,
    flex: 1,
  },
  container: {
    alignItems: 'center',
    flex: 1,
    gap: designTokens.spacing.lg,
    justifyContent: 'center',
    padding: designTokens.spacing.xxl,
  },
  label: {
    color: designTokens.provisional.colors.authForeground,
    fontSize: 16,
    textAlign: 'center',
  },
});
