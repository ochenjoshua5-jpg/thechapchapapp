import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react-native';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { designTokens } from '@/src/theme/tokens';

type AuthLayoutProps = {
  title: string;
  step: 1 | 2;
  onBack: () => void;
  children: ReactNode;
};

export function AuthLayout({ title, step, onBack, children }: AuthLayoutProps) {
  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          hitSlop={10}
          onPress={onBack}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <ArrowLeft color={designTokens.provisional.colors.authForeground} size={24} />
        </Pressable>
        <View style={styles.headerTitle}>
          <Text style={styles.eyebrow}>CHAPCHAP AUTH</Text>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        </View>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.keyboardArea} testID="auth-keyboard-avoiding">
        <ScrollView
          testID="auth-form-scroll"
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            <View accessible accessibilityLabel={`Step ${step} of 2`} style={styles.progressContainer}>
              <View style={styles.progressBars}>
                <View style={[styles.progressBar, styles.progressActive]} />
                <View style={[styles.progressBar, step === 2 && styles.progressActive]} />
              </View>
              <Text style={styles.stepLabel}>STEP {step} OF 2 · {step === 1 ? 'ACCOUNT ACCESS' : 'EMAIL & PASSWORD'}</Text>
            </View>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  keyboardArea: { flex: 1 },
  safeArea: {
    backgroundColor: designTokens.provisional.colors.authCanvas,
    flex: 1,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: designTokens.spacing.md,
    minHeight: 76,
    paddingHorizontal: designTokens.spacing.lg,
    paddingVertical: designTokens.spacing.sm,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: designTokens.radii.large,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
  },
  pressed: {
    opacity: 0.72,
  },
  headerTitle: {
    alignItems: 'center',
    flex: 1,
  },
  eyebrow: {
    color: designTokens.provisional.colors.accentTeal,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
  },
  title: {
    color: designTokens.provisional.colors.authForeground,
    fontSize: 21,
    fontWeight: '700',
    marginTop: designTokens.spacing.xxs,
    textAlign: 'center',
  },
  headerSpacer: {
    height: 48,
    width: 48,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: designTokens.spacing.lg,
    paddingVertical: designTokens.spacing.md,
  },
  card: {
    alignSelf: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderRadius: designTokens.radii.large,
    gap: designTokens.spacing.xl,
    maxWidth: 520,
    padding: designTokens.spacing.xxl,
    width: '100%',
  },
  progressContainer: {
    gap: designTokens.spacing.sm,
  },
  progressBars: {
    flexDirection: 'row',
    gap: designTokens.spacing.sm,
  },
  progressBar: {
    backgroundColor: designTokens.colors.primarySoft,
    borderRadius: designTokens.radii.pill,
    flex: 1,
    height: 6,
  },
  progressActive: {
    backgroundColor: designTokens.verified.colors.primary,
  },
  stepLabel: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
