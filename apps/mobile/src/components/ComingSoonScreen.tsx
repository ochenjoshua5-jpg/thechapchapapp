import { AppShell } from '@/src/components/AppShell';
import { Button } from '@/src/components/Button';
import { EmptyState } from '@/src/components/EmptyState';

type ComingSoonScreenProps = {
  title: string;
  onSafetyCentre?: () => void;
};

export function ComingSoonScreen({ title, onSafetyCentre }: ComingSoonScreenProps) {
  return (
    <AppShell title={title}>
      <EmptyState title="Coming soon" message="This space is being prepared." />
      {onSafetyCentre ? <Button onPress={onSafetyCentre} variant="secondary">Open Safety Centre</Button> : null}
    </AppShell>
  );
}
