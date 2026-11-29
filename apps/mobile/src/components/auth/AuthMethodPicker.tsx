import { ArrowRight, KeyRound, Mail, Phone, ShieldCheck } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/src/auth/AuthProvider';
import { getSafeErrorMessage } from '@/src/auth/errors';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/Button';
import { designTokens } from '@/src/theme/tokens';

export function AuthMethodPicker() {
  const router = useRouter();
  const auth = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canUseEmail = auth.mode === 'local-supabase';

  const continueAsDemo = async () => {
    setError(null);
    setLoading(true);
    try {
      await auth.signInWithDemo();
      router.replace('/(tabs)');
    } catch (caught) {
      setError(getSafeErrorMessage(caught));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout onBack={() => router.back()} step={1} title="Choose how to join">
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={styles.heading}>Jangu, join the vibe</Text>
        <Text style={styles.subheading}>Pick a local sign-in method. No phone codes or paid provider required.</Text>
      </View>

      {auth.configurationNotice ? (
        <View accessibilityLiveRegion="polite" style={styles.notice}>
          <ShieldCheck color={designTokens.verified.colors.primary} size={20} />
          <Text style={styles.noticeText}>{auth.configurationNotice}</Text>
        </View>
      ) : null}

      <Pressable
        accessibilityHint={canUseEmail ? 'Opens email and password sign-in' : 'Local Supabase is not configured'}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canUseEmail }}
        disabled={!canUseEmail}
        onPress={() => router.push('/auth/sign-in')}
        style={({ pressed }) => [styles.methodCard, !canUseEmail && styles.disabledCard, pressed && canUseEmail && styles.pressed]}
      >
        <View style={styles.methodIcon}>
          <Mail color={designTokens.verified.colors.primary} size={24} />
        </View>
        <View style={styles.methodCopy}>
          <Text style={styles.methodTitle}>Email and password</Text>
          <Text style={styles.methodSubtitle}>{canUseEmail ? 'Connect to your local Supabase account' : 'Available when local Supabase is configured'}</Text>
        </View>
        <ArrowRight color={canUseEmail ? designTokens.verified.colors.primary : '#B8B5C2'} size={20} />
      </Pressable>

      <View accessible accessibilityLabel="Phone sign-in unavailable" accessibilityRole="text" style={[styles.methodCard, styles.unavailableCard]}>
        <View style={[styles.methodIcon, styles.mutedIcon]}>
          <Phone color={designTokens.provisional.colors.mutedForeground} size={23} />
        </View>
        <View style={styles.methodCopy}>
          <Text style={styles.methodTitle}>Phone number</Text>
          <Text style={styles.methodSubtitle}>SMS and OTP are intentionally not configured</Text>
        </View>
        <Text style={styles.unavailableLabel}>Unavailable</Text>
      </View>

      {auth.demoLoginAvailable ? (
        <View style={styles.demoBlock}>
          <View style={styles.demoHeading}>
            <KeyRound color={designTokens.provisional.colors.accentTeal} size={18} />
            <Text style={styles.demoTitle}>For local testing</Text>
          </View>
          <Text style={styles.demoCopy}>A synthetic account is stored only on this development device. It does not represent a student or verify anyone.</Text>
          {error ? <Text accessibilityRole="alert" style={styles.errorText}>{error}</Text> : null}
          <Button loading={loading} onPress={() => void continueAsDemo()} testID="continue-local-demo">
            Continue as synthetic demo account
          </Button>
        </View>
      ) : null}

      <View style={styles.signupArea}>
        <Text style={styles.signupCopy}>
          {auth.canSignUp
            ? 'Local test signup is enabled for this development build; real-user signup remains gated.'
            : 'New account creation is off by default. Enable it only for a verified local test setup.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/auth/sign-up')}
          style={styles.signupLink}
        >
          <Text style={styles.signupLinkText}>See sign-up options</Text>
          <ArrowRight color={designTokens.verified.colors.primary} size={17} />
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  intro: {
    gap: 8,
  },
  heading: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: 34,
  },
  subheading: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 16,
    lineHeight: 24,
  },
  notice: {
    alignItems: 'flex-start',
    backgroundColor: '#F5F2FF',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 10,
    padding: 13,
  },
  noticeText: {
    color: designTokens.provisional.colors.foreground,
    flex: 1,
    lineHeight: 20,
  },
  methodCard: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.white,
    borderColor: designTokens.verified.colors.divider,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    minHeight: 86,
    padding: 14,
  },
  disabledCard: {
    opacity: 0.7,
  },
  unavailableCard: {
    backgroundColor: '#FBFAFD',
    borderStyle: 'dashed',
  },
  pressed: {
    backgroundColor: '#F8F6FF',
  },
  methodIcon: {
    alignItems: 'center',
    backgroundColor: designTokens.verified.colors.inputDefault,
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  mutedIcon: {
    backgroundColor: '#F1F0F4',
  },
  methodCopy: {
    flex: 1,
    gap: 4,
  },
  methodTitle: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 17,
    fontWeight: '700',
  },
  methodSubtitle: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 18,
  },
  unavailableLabel: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 11,
    fontWeight: '700',
    maxWidth: 70,
    textAlign: 'right',
  },
  demoBlock: {
    backgroundColor: designTokens.provisional.colors.authSurface,
    borderColor: '#41365D',
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 16,
  },
  demoHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  demoTitle: {
    color: designTokens.provisional.colors.authForeground,
    fontSize: 15,
    fontWeight: '700',
  },
  demoCopy: {
    color: designTokens.provisional.colors.authMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  errorText: {
    color: '#A3293A',
    lineHeight: 20,
  },
  signupArea: {
    alignItems: 'center',
    gap: 8,
    paddingBottom: 4,
  },
  signupCopy: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  signupLink: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minHeight: 44,
  },
  signupLinkText: {
    color: designTokens.verified.colors.primary,
    fontWeight: '700',
  },
});
