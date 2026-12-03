import { Eye, EyeOff, MailCheck } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AuthFailure, useAuth } from '@/src/auth';
import { getSafeErrorMessage } from '@/src/auth/errors';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/Button';
import { OfflineBanner } from '@/src/components/OfflineBanner';
import { TextField } from '@/src/components/TextField';
import { designTokens } from '@/src/theme/tokens';

type AuthTab = 'sign-in' | 'sign-up';

type EmailAuthScreenProps = {
  mode: AuthTab;
};

const MIN_PASSWORD_LENGTH = 8;

function validateEmail(email: string): string | null {
  if (!email.trim()) {
    return 'Enter your email address.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'That email doesn’t look right. Check it and try again.';
  }
  return null;
}

function toFailure(error: unknown): AuthFailure {
  return error instanceof AuthFailure ? error : new AuthFailure('UNKNOWN', getSafeErrorMessage(error));
}

/**
 * One screen for both signing in and creating an account, following the
 * single-form pattern used by Supabase Auth UI, Clerk and Auth.js: one tab switch,
 * email + password only, Enter submits, and a clear "check your inbox" step.
 */
export function EmailAuthScreen({ mode }: EmailAuthScreenProps) {
  const router = useRouter();
  const auth = useAuth();
  const passwordRef = useRef<TextInput>(null);
  const [tab, setTab] = useState<AuthTab>(mode);
  const isSignUp = tab === 'sign-up';
  const emailAvailable = auth.mode === 'local-supabase' || auth.mode === 'supabase';
  const formAvailable = emailAvailable && (!isSignUp || auth.canSignUp);
  const showDemo = typeof __DEV__ !== 'undefined' && __DEV__ && auth.mode === 'demo' && auth.demoLoginAvailable;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<AuthFailure | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  const clearMessages = () => {
    setFormError(null);
    setAuthError(null);
    setInfoMessage(null);
  };

  const switchTab = (next: AuthTab) => {
    if (next === tab) return;
    clearMessages();
    setTab(next);
  };

  const cleanEmail = () => email.trim().toLowerCase();

  const signIn = async () => {
    try {
      await auth.signInWithEmail({ email: cleanEmail(), password });
      router.replace('/');
    } catch (error) {
      const failure = toFailure(error);
      if (failure.code === 'EMAIL_NOT_CONFIRMED') {
        setAwaitingConfirmation(true);
      }
      setAuthError(failure);
    }
  };

  const submit = async () => {
    clearMessages();

    if (!emailAvailable) {
      setFormError('Email sign-in isn’t available in this build.');
      return;
    }
    if (isSignUp && !auth.canSignUp) {
      setFormError('Account creation isn’t open yet.');
      return;
    }
    const emailError = validateEmail(email);
    if (emailError) {
      setFormError(emailError);
      return;
    }
    if (!password) {
      setFormError('Enter your password.');
      passwordRef.current?.focus();
      return;
    }
    if (isSignUp && password.length < MIN_PASSWORD_LENGTH) {
      setFormError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`);
      passwordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (isSignUp) {
        const result = await auth.signUpWithEmail({ email: cleanEmail(), password });
        if (result.status === 'confirmation-required') {
          setAwaitingConfirmation(true);
          return;
        }
        router.replace('/');
      } else {
        await signIn();
      }
    } catch (error) {
      setAuthError(toFailure(error));
    } finally {
      setSubmitting(false);
    }
  };

  const confirmedSignIn = async () => {
    clearMessages();
    setSubmitting(true);
    try {
      await signIn();
    } finally {
      setSubmitting(false);
    }
  };

  const resend = async () => {
    clearMessages();
    setSubmitting(true);
    try {
      await auth.resendConfirmation(cleanEmail());
      setInfoMessage('Sent. It can take a minute, so check spam too.');
    } catch (error) {
      setAuthError(toFailure(error));
    } finally {
      setSubmitting(false);
    }
  };

  const requestReset = async () => {
    clearMessages();
    const emailError = validateEmail(email);
    if (emailError) {
      setFormError('Type your email above, then tap “Forgot password?” again.');
      return;
    }
    setSubmitting(true);
    try {
      await auth.requestPasswordReset(cleanEmail());
      setInfoMessage('If an account exists for that email, check your inbox for a reset link.');
    } catch (error) {
      setAuthError(toFailure(error));
    } finally {
      setSubmitting(false);
    }
  };

  const continueAsDemo = async () => {
    clearMessages();
    setSubmitting(true);
    try {
      await auth.signInWithDemo();
      router.replace('/');
    } catch (error) {
      setAuthError(toFailure(error));
    } finally {
      setSubmitting(false);
    }
  };

  const messages = (
    <>
      {authError?.code === 'OFFLINE' ? <OfflineBanner isOffline message={authError.message} /> : null}
      {formError ? <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.formError}>{formError}</Text> : null}
      {authError && authError.code !== 'OFFLINE' ? (
        <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.formError}>{authError.message}</Text>
      ) : null}
      {infoMessage ? (
        <Text accessibilityLiveRegion="polite" accessibilityRole="text" style={styles.infoSuccess}>{infoMessage}</Text>
      ) : null}
    </>
  );

  if (awaitingConfirmation) {
    return (
      <AuthLayout onBack={() => { clearMessages(); setAwaitingConfirmation(false); }} title="Check your inbox">
        <View style={styles.form}>
          <View style={styles.confirmIcon}>
            <MailCheck color={designTokens.verified.colors.primary} size={30} />
          </View>
          <View style={styles.intro}>
            <Text accessibilityRole="header" style={styles.heading}>Confirm your email</Text>
            <Text style={styles.subheading}>
              We sent a link to <Text style={styles.emphasis}>{cleanEmail()}</Text>. Tap it, then come back and continue.
            </Text>
          </View>
          {messages}
          <Button loading={submitting} onPress={() => void confirmedSignIn()} testID="confirmed-sign-in">
            I’ve confirmed, continue
          </Button>
          <Button disabled={submitting} onPress={() => void resend()} testID="resend-confirmation" variant="secondary">
            Resend email
          </Button>
          <Pressable
            accessibilityRole="button"
            onPress={() => { clearMessages(); setAwaitingConfirmation(false); }}
            style={styles.linkButton}
          >
            <Text style={styles.linkText}>Use a different email</Text>
          </Pressable>
        </View>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout onBack={() => router.back()} title="ChapChap">
      <View style={styles.form}>
        <View accessibilityRole="tablist" style={styles.tabs}>
          {(['sign-in', 'sign-up'] as const).map((item) => {
            const selected = tab === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                onPress={() => switchTab(item)}
                style={[styles.tab, selected && styles.tabSelected]}
                testID={`auth-tab-${item}`}
              >
                <Text style={[styles.tabText, selected && styles.tabTextSelected]}>
                  {item === 'sign-in' ? 'Sign in' : 'Sign up'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.intro}>
          <Text accessibilityRole="header" style={styles.heading}>{isSignUp ? 'Create your account' : 'Welcome back'}</Text>
          <Text style={styles.subheading}>
            {isSignUp ? 'Just an email and a password. Takes about 10 seconds.' : 'Sign in to catch up with your people.'}
          </Text>
        </View>

        {auth.mode === 'unavailable' && auth.configurationNotice ? (
          <View accessibilityRole="text" style={styles.gateBox}>
            <Text style={styles.gateText}>{auth.configurationNotice}</Text>
          </View>
        ) : null}

        {messages}

        <TextField
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          autoFocus={formAvailable}
          editable={formAvailable}
          keyboardType="email-address"
          label="Email address"
          onChangeText={setEmail}
          onSubmitEditing={() => passwordRef.current?.focus()}
          placeholder="you@example.com"
          returnKeyType="next"
          submitBehavior="submit"
          textContentType={isSignUp ? 'emailAddress' : 'username'}
          value={email}
        />

        <View style={styles.passwordField}>
          <TextField
            ref={passwordRef}
            autoCapitalize="none"
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            autoCorrect={false}
            editable={formAvailable}
            label="Password"
            onChangeText={setPassword}
            onSubmitEditing={() => void submit()}
            placeholder={isSignUp ? 'At least 8 characters' : 'Your password'}
            returnKeyType="go"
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

        {isSignUp && formAvailable && password.length > 0 && password.length < MIN_PASSWORD_LENGTH ? (
          <Text style={styles.hint}>{MIN_PASSWORD_LENGTH - password.length} more character{MIN_PASSWORD_LENGTH - password.length === 1 ? '' : 's'} to go</Text>
        ) : null}

        {isSignUp && !auth.canSignUp && emailAvailable ? (
          <View accessibilityRole="text" style={styles.gateBox}>
            <Text style={styles.gateText}>Account creation isn’t open yet. Already have an account? Use Sign in.</Text>
          </View>
        ) : null}

        <Button disabled={!formAvailable} loading={submitting} onPress={() => void submit()} testID="email-auth-submit">
          {isSignUp ? 'Create account' : 'Sign in'}
        </Button>

        {!isSignUp && emailAvailable ? (
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: submitting }} disabled={submitting} onPress={() => void requestReset()} style={styles.linkButton}>
            <Text style={styles.linkText}>Forgot password?</Text>
          </Pressable>
        ) : null}

        {showDemo ? (
          <Button loading={submitting} onPress={() => void continueAsDemo()} variant="secondary" testID="email-auth-demo">
            Preview Demo Mode
          </Button>
        ) : null}

        <Pressable accessibilityRole="button" onPress={() => switchTab(isSignUp ? 'sign-in' : 'sign-up')} style={styles.linkButton}>
          <Text style={styles.switchText}>
            {isSignUp ? 'Already have an account? ' : 'New to ChapChap? '}
            <Text style={styles.linkText}>{isSignUp ? 'Sign in' : 'Create an account'}</Text>
          </Text>
        </Pressable>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: designTokens.spacing.lg,
  },
  tabs: {
    backgroundColor: '#F1EEFA',
    borderRadius: 14,
    flexDirection: 'row',
    padding: 4,
  },
  tab: {
    alignItems: 'center',
    borderRadius: 11,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
  },
  tabSelected: {
    backgroundColor: designTokens.verified.colors.white,
    shadowColor: '#1B1030',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  },
  tabText: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 15,
    fontWeight: '700',
  },
  tabTextSelected: {
    color: designTokens.verified.colors.primary,
  },
  intro: {
    gap: designTokens.spacing.xs,
  },
  heading: {
    color: designTokens.provisional.colors.foreground,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  subheading: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 15,
    lineHeight: 22,
  },
  emphasis: {
    color: designTokens.provisional.colors.foreground,
    fontWeight: '700',
  },
  confirmIcon: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: designTokens.verified.colors.inputDefault,
    borderRadius: 18,
    height: 60,
    justifyContent: 'center',
    width: 60,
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
  hint: {
    color: designTokens.provisional.colors.mutedForeground,
    fontSize: 13,
    marginTop: -designTokens.spacing.sm,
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
    minHeight: 44,
    paddingHorizontal: designTokens.spacing.sm,
  },
  switchText: {
    color: designTokens.provisional.colors.mutedForeground,
    textAlign: 'center',
  },
  linkText: {
    color: designTokens.verified.colors.primary,
    fontWeight: '700',
    textAlign: 'center',
  },
});
