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

      <Text style={styles.footer}>Local prototype · no phone, SMS, or paid email provider</Text>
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
    gap: 12,
    minHeight: 76,
    paddingHorizontal: 18,
    paddingVertical: 8,
  },
  backButton: {
    alignItems: 'center',
    borderRadius: 24,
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
    marginTop: 2,
    textAlign: 'center',
  },
  headerSpacer: {
    height: 48,
    width: 48,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  card: {
    alignSelf: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderRadius: 26,
    gap: 20,
    maxWidth: 520,
    padding: 24,
    width: '100%',
  },
  progressContainer: {
    gap: 10,
  },
  progressBars: {
    flexDirection: 'row',
    gap: 8,
  },
  progressBar: {
    backgroundColor: '#EAE5F8',
    borderRadius: 999,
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
  footer: {
    color: designTokens.provisional.colors.authMuted,
    fontSize: 12,
    paddingBottom: 12,
    paddingHorizontal: 20,
    textAlign: 'center',
  },
});
