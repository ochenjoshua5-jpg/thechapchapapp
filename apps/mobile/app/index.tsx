import { useAuth } from '@/src/auth/AuthProvider';
import { AuthLoadingView } from '@/src/components/auth/AuthLoadingView';
import { WelcomeFlow } from '@/src/components/auth/WelcomeFlow';
import { OnboardingAccessGate } from '@/src/components/onboarding/OnboardingAccessGate';

export default function WelcomeRoute() {
  const { status, session } = useAuth();

  if (status === 'loading') {
    return <AuthLoadingView />;
  }
  if (status === 'signed-out') {
    return <WelcomeFlow />;
  }
  if (!session) {
    return <AuthLoadingView />;
  }
  return <OnboardingAccessGate userId={session.userId} />;
}
