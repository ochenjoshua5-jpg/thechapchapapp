import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AuthFailure, useAuth } from '@/src/auth';
import { getSafeErrorMessage } from '@/src/auth/errors';
import { AuthLayout } from '@/src/components/auth/AuthLayout';
import { Button } from '@/src/components/Button';
import { TextField } from '@/src/components/TextField';
import { designTokens } from '@/src/theme/tokens';

/** Reached from the reset-password link in email. Sets the new password, then opens the app. */
export function NewPasswordScreen() {
  const auth = useAuth();
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setFormError(null);
    if (password.length < 8) {
      setFormError('Choose a password with at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setFormError('Those passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await auth.updatePassword(password);
      router.replace('/');
    } catch (error) {
      setFormError(error instanceof AuthFailure ? error.message : getSafeErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Set a new password" step={2} onBack={() => router.replace('/auth/sign-in')}>
      <View style={styles.form}>
        <Text style={styles.subheading}>Use the link from your reset email. Links expire after a short time.</Text>

        {formError ? (
          <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={styles.formError}>{formError}</Text>
        ) : null}

        <TextField
          autoComplete="new-password"
          label="New password"
          onChangeText={setPassword}
          placeholder="At least 8 characters"
          secureTextEntry
          value={password}
        />
        <TextField
          autoComplete="new-password"
          label="Confirm new password"
          onChangeText={setConfirmPassword}
          placeholder="Enter it again"
          secureTextEntry
          value={confirmPassword}
        />

        <Button loading={submitting} onPress={() => void submit()} testID="new-password-submit">
          Save new password
        </Button>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: designTokens.spacing.md,
  },
  subheading: {
    color: designTokens.provisional.colors.mutedForeground,
  },
  formError: {
    color: designTokens.provisional.colors.foreground,
  },
});
