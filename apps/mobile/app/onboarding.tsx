import { Redirect } from 'expo-router';

import { useAuth } from '@/src/auth/AuthProvider';
import { AuthLoadingView } from '@/src/components/auth/AuthLoadingView';
import { OnboardingFlow } from '@/src/components/onboarding/OnboardingFlow';

export default function OnboardingRoute() {
  const { status, session } = useAuth();

  if (status === 'loading') {
    return <AuthLoadingView />;
  }
  if (status === 'signed-out' || !session) {
    return <Redirect href="/" />;
  }
  return <OnboardingFlow userId={session.userId} />;
}
