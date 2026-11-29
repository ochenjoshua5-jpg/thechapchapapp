import { Redirect } from 'expo-router';

import { useAuth } from '@/src/auth/AuthProvider';
import { AuthLoadingView } from '@/src/components/auth/AuthLoadingView';
import { WelcomeFlow } from '@/src/components/auth/WelcomeFlow';

export default function WelcomeRoute() {
  const { status } = useAuth();

  if (status === 'loading') {
    return <AuthLoadingView />;
  }
  if (status === 'signed-in') {
    return <Redirect href="/(tabs)" />;
  }
  return <WelcomeFlow />;
}
