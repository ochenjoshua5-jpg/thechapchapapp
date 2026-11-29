import { AppShell } from '@/src/components/AppShell';
import { EmptyState } from '@/src/components/EmptyState';

type ComingSoonScreenProps = {
  title: string;
};

export function ComingSoonScreen({ title }: ComingSoonScreenProps) {
  return (
    <AppShell title={title}>
      <EmptyState title="Coming soon" message="This space is being prepared." />
    </AppShell>
  );
}
