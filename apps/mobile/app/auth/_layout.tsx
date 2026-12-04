import { Redirect, Stack, usePathname } from 'expo-router';

import { resolveAuthRoute, useAuth } from '@/src/auth/AuthProvider';
import { AuthLoadingView } from '@/src/components/auth/AuthLoadingView';
import { designTokens } from '@/src/theme/tokens';

export default function AuthLayoutRoute() {
  const { status } = useAuth();
  const pathname = usePathname();
  // A reset link signs the user in briefly. Keep them on the set-password screen instead of sending them home.
  const isPasswordReset = pathname === '/auth/new-password';
  const routeDecision = isPasswordReset && status !== 'loading' ? 'allow' : resolveAuthRoute(status);

  if (routeDecision === 'loading') {
    return <AuthLoadingView />;
  }
  if (routeDecision === 'redirect-to-home') {
    return <Redirect href="/" />;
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
      <Stack.Screen name="new-password" />
    </Stack>
  );
}
