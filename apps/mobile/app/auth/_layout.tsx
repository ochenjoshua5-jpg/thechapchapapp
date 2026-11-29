import { Redirect, Stack } from 'expo-router';

import { resolveAuthRoute, useAuth } from '@/src/auth/AuthProvider';
import { AuthLoadingView } from '@/src/components/auth/AuthLoadingView';
import { designTokens } from '@/src/theme/tokens';

export default function AuthLayoutRoute() {
  const { status } = useAuth();
  const routeDecision = resolveAuthRoute(status);

  if (routeDecision === 'loading') {
    return <AuthLoadingView />;
  }
  if (routeDecision === 'redirect-to-tabs') {
    return <Redirect href="/(tabs)" />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: designTokens.provisional.colors.authCanvas },
      }}
    >
      <Stack.Screen name="method" />
      <Stack.Screen name="sign-in" />
      <Stack.Screen name="sign-up" />
    </Stack>
  );
}
