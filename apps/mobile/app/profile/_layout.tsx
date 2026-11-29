import { Redirect, Stack } from 'expo-router';

import { resolveProtectedRoute, useAuth } from '@/src/auth/AuthProvider';
import { AuthLoadingView } from '@/src/components/auth/AuthLoadingView';
import { OnboardingAccessGate } from '@/src/components/onboarding/OnboardingAccessGate';

export default function ProfileScreensLayout() {
  const { status, session } = useAuth();
  const decision = resolveProtectedRoute(status);

  if (decision === 'loading' || !session && status === 'signed-in') {
    return <AuthLoadingView />;
  }
  if (decision === 'redirect-to-welcome') {
    return <Redirect href="/" />;
  }

  return (
    <OnboardingAccessGate userId={session?.userId ?? ''}>
      <Stack screenOptions={{ headerShown: false }} />
    </OnboardingAccessGate>
  );
}
