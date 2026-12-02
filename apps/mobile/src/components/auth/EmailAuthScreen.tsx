import { Eye, EyeOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthFailure, useAuth } from '@/src/auth';
import { getSafeErrorMessage } from '@/src/auth/errors';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/Button';
import { OfflineBanner } from '@/src/components/OfflineBanner';
import { TextField } from '@/src/components/TextField';
import { designTokens } from '@/src/theme/tokens';

type EmailAuthScreenProps = {
  mode: 'sign-in' | 'sign-up';
};

function validateEmail(email: string): string | null {
  if (!email.trim()) {
    return 'Enter your email address.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Enter a valid email address.';
  }
  return null;
}

export function EmailAuthScreen({ mode }: EmailAuthScreenProps) {
  const router = useRouter();
  const auth = useAuth();
  const isSignUp = mode === 'sign-up';
  const emailAvailable = auth.mode === 'local-supabase';
  const formAvailable = emailAvailable && (!isSignUp || auth.canSignUp);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<AuthFailure | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const submit = async () => {
    setFormError(null);
    setAuthError(null);
    setInfoMessage(null);

    if (!emailAvailable) {
      setFormError('Email sign-in is not available yet.');
      return;
    }
    if (isSignUp && !auth.canSignUp) {
      setFormError('New account creation is not available yet.');
      return;
    }

    const emailError = validateEmail(email);
    if (emailError) {
      setFormError(emailError);
      return;
    }
    if (!password) {
      setFormError('Enter your password.');
      return;
    }
    if (isSignUp && password !== confirmPassword) {
      setFormError('Those passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const credentials = { email: email.trim().toLowerCase(), password };
      if (isSignUp) {
        const result = await auth.signUpWithEmail(credentials);
        if (result.status === 'confirmation-required') {
          setInfoMessage('If confirmation is required, check your email, then sign in.');
          return;
        }
      } else {
        await auth.signInWithEmail(credentials);
      }
      router.replace('/');
    } catch (error) {
      const mapped = error instanceof AuthFailure ? error : new AuthFailure('UNKNOWN', getSafeErrorMessage(error));
      setAuthError(mapped);
    } finally {
      setSubmitting(false);
    }
  };

  const continueAsGuest = async () => {
    setFormError(null);
    setAuthError(null);
    setSubmitting(true);
    try {
      await auth.signInWithDemo();
      router.replace('/');
    } catch (error) {
      const mapped = error instanceof AuthFailure ? error : new AuthFailure('UNKNOWN', getSafeErrorMessage(error));
      setAuthError(mapped);
    } finally {
      setSubmitting(false);
    }
  };

  const title = isSignUp ? 'Create account' : 'Email sign-in';

  return (
    <AuthLayout onBack={() => router.back()} step={2} title={title}>
      <View style={styles.form}>
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.heading}>{isSignUp ? 'Start with your email' : 'Welcome back'}</Text>
          <Text style={styles.subheading}>
            {isSignUp
              ? 'Create an account with email and password. No school or phone details are collected here.'
              : 'Sign in to ChapChap with your email and password.'}
          </Text>
        </View>

        {authError?.code === 'OFFLINE' ? <OfflineBanner isOffline message={authError.message} /> : null}
        {formError ? <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.formError}>{formError}</Text> : null}
        {authError && authError.code !== 'OFFLINE' ? (
          <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.formError}>{authError.message}</Text>
        ) : null}
        {infoMessage ? (
          <Text accessibilityLiveRegion="polite" accessibilityRole="text" style={styles.infoSuccess}>{infoMessage}</Text>
        ) : null}

        <TextField
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          editable={formAvailable}
          keyboardType="email-address"
          label="Email address"
          onChangeText={setEmail}
          placeholder="you@example.com"
          returnKeyType="next"
          textContentType="emailAddress"
          value={email}
        />

        <View style={styles.passwordField}>
          <TextField
            autoCapitalize="none"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            editable={formAvailable}
            label={isSignUp ? 'Create password' : 'Password'}
            onChangeText={setPassword}
            placeholder="Enter your password"
            secureTextEntry={!showPassword}
            style={{ paddingRight: designTokens.spacing.xxxxxl }}
            textContentType={isSignUp ? 'newPassword' : 'password'}
            value={password}
          />
          <Pressable
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
            onPress={() => setShowPassword((visible) => !visible)}
            style={styles.visibilityButton}
          >
            {showPassword
              ? <EyeOff color={designTokens.provisional.colors.mutedForeground} size={20} />
              : <Eye color={designTokens.provisional.colors.mutedForeground} size={20} />}
          </Pressable>
        </View>

        {isSignUp ? (
          <TextField
            autoCapitalize="none"
            autoComplete="new-password"
            editable={formAvailable}
            label="Confirm password"
            onChangeText={setConfirmPassword}
            placeholder="Enter it again"
            secureTextEntry={!showPassword}
            textContentType="newPassword"
            value={confirmPassword}
          />
        ) : null}

        {!formAvailable ? (
          <View accessibilityRole="text" style={styles.gateBox}>
            <Text style={styles.gateText}>
              {isSignUp
                ? 'Account creation is not available yet.'
                : 'Email sign-in is not available right now.'}
            </Text>
          </View>
        ) : null}

        <Button disabled={!formAvailable} loading={submitting} onPress={() => void submit()} testID="email-auth-submit">
          {isSignUp ? 'Create account' : 'Sign in'}
        </Button>

        {auth.demoLoginAvailable && !isSignUp ? (
          <Button loading={submitting} onPress={() => void continueAsGuest()} variant="secondary" testID="email-auth-guest">
            Continue as guest
          </Button>
        ) : null}

        {isSignUp ? (
          <Pressable accessibilityLabel="Already have an account? Sign in" accessibilityRole="button" onPress={() => router.replace('/auth/sign-in')} style={styles.linkButton}>
            <Text style={styles.linkText}>Already have an account? Sign in</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityLabel={auth.canSignUp ? 'Create an account' : 'Sign-up is not available yet'} accessibilityRole="button" onPress={() => router.push('/auth/sign-up')} style={styles.linkButton}>
            <Text style={styles.linkText}>{auth.canSignUp ? 'Create an account' : 'Sign-up is not available yet'}</Text>
          </Pressable>
        )}
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: designTokens.spacing.lg,
  },
  intro: {
    gap: designTokens.spacing.sm,
    marginBottom: designTokens.spacing.xxs,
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
    fontSize: 15,
    lineHeight: 23,
  },
  formError: {
    backgroundColor: designTokens.colors.dangerSurface,
    borderColor: designTokens.verified.colors.error,
    borderRadius: designTokens.radii.control,
    borderWidth: 1,
    color: designTokens.colors.dangerStrong,
    lineHeight: 21,
    padding: designTokens.spacing.md,
  },
  infoSuccess: {
    backgroundColor: designTokens.colors.successSurface,
    borderRadius: designTokens.radii.control,
    color: designTokens.colors.success,
    lineHeight: 21,
    padding: designTokens.spacing.md,
  },
  passwordField: {
    justifyContent: 'center',
  },
  visibilityButton: {
    alignItems: 'center',
    bottom: 4,
    justifyContent: 'center',
    minHeight: 48,
    minWidth: 48,
    position: 'absolute',
    right: 2,
  },
  gateBox: {
    backgroundColor: designTokens.colors.surfaceSubtle,
    borderRadius: designTokens.radii.control,
    padding: designTokens.spacing.md,
  },
  gateText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    lineHeight: 20,
  },
  linkButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: designTokens.spacing.sm,
  },
  linkText: {
    color: designTokens.verified.colors.primary,
    fontWeight: '700',
    textAlign: 'center',
  },
});
