import { Eye, EyeOff } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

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
      setFormError('Email and password require a local Supabase configuration. Use the synthetic demo account in development.');
      return;
    }
    if (isSignUp && !auth.canSignUp) {
      setFormError('New account creation is off by default. Use a local test account or enable signup only for a verified local setup.');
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
          setInfoMessage('If local confirmation is enabled, confirm the account in the local Supabase test inbox, then sign in.');
          return;
        }
      } else {
        await auth.signInWithEmail(credentials);
      }
      router.replace('/(tabs)');
    } catch (error) {
      const mapped = error instanceof AuthFailure ? error : new AuthFailure('UNKNOWN', getSafeErrorMessage(error));
      setAuthError(mapped);
    } finally {
      setSubmitting(false);
    }
  };

  const continueAsDemo = async () => {
    setFormError(null);
    setAuthError(null);
    setSubmitting(true);
    try {
      await auth.signInWithDemo();
      router.replace('/(tabs)');
    } catch (error) {
      const mapped = error instanceof AuthFailure ? error : new AuthFailure('UNKNOWN', getSafeErrorMessage(error));
      setAuthError(mapped);
    } finally {
      setSubmitting(false);
    }
  };

  const title = isSignUp ? 'Create local account' : 'Email sign-in';

  return (
    <AuthLayout onBack={() => router.back()} step={2} title={title}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.form}>
        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.heading}>{isSignUp ? 'Start with your email' : 'Welcome back'}</Text>
          <Text style={styles.subheading}>
            {isSignUp
              ? 'Create a local test account using email and password. No school or phone details are collected here.'
              : 'Sign in to your local account. Your password is sent only to the configured local Supabase Auth service.'}
          </Text>
        </View>

        {auth.configurationNotice ? (
          <View accessibilityLiveRegion="polite" style={styles.infoBox}>
            <Text style={styles.infoText}>{auth.configurationNotice}</Text>
          </View>
        ) : null}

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
          placeholder="you@example.test"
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
            style={{ paddingRight: 54 }}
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
                ? 'Sign-up is off by default. Use a local test account; no paid email or custom OTP flow is enabled.'
                : 'Email sign-in is available only with a local Supabase stack. No hosted auth endpoint is used.'}
            </Text>
          </View>
        ) : null}

        <Button disabled={!formAvailable} loading={submitting} onPress={() => void submit()} testID="email-auth-submit">
          {isSignUp ? 'Create local account' : 'Sign in'}
        </Button>

        {auth.demoLoginAvailable && !isSignUp ? (
          <Button loading={submitting} onPress={() => void continueAsDemo()} variant="secondary" testID="email-auth-demo">
            Continue as synthetic demo account
          </Button>
        ) : null}

        {isSignUp ? (
          <Pressable accessibilityRole="button" onPress={() => router.replace('/auth/sign-in')} style={styles.linkButton}>
            <Text style={styles.linkText}>Already have a local test account? Sign in</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" onPress={() => router.push('/auth/sign-up')} style={styles.linkButton}>
            <Text style={styles.linkText}>{auth.canSignUp ? 'Create a local test account' : 'New account creation is gated'}</Text>
          </Pressable>
        )}
      </KeyboardAvoidingView>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: 18,
  },
  intro: {
    gap: 8,
    marginBottom: 2,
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
  infoBox: {
    backgroundColor: '#F4F1FF',
    borderRadius: 12,
    padding: 12,
  },
  infoText: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 13,
    lineHeight: 19,
  },
  formError: {
    backgroundColor: '#FFF0F2',
    borderColor: designTokens.verified.colors.error,
    borderRadius: 12,
    borderWidth: 1,
    color: '#7B2430',
    lineHeight: 21,
    padding: 12,
  },
  infoSuccess: {
    backgroundColor: '#EAFBF8',
    borderRadius: 12,
    color: '#125F56',
    lineHeight: 21,
    padding: 12,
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
    backgroundColor: '#F5F4F8',
    borderRadius: 12,
    padding: 12,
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
    paddingHorizontal: 8,
  },
  linkText: {
    color: designTokens.verified.colors.primary,
    fontWeight: '700',
    textAlign: 'center',
  },
});
