import { useAuth } from '@/src/auth/AuthProvider';
import { FeedScreen } from '@/src/components/feed/FeedScreen';

export default function HomeRoute() {
  const { session } = useAuth();
  const userId = session?.userId ?? '';
  return <FeedScreen key={userId} userId={userId} />;
}
