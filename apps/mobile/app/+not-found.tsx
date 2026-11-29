import { AppShell } from '@/src/components/AppShell';
import { EmptyState } from '@/src/components/EmptyState';

export default function NotFoundScreen() {
  return (
    <AppShell title="ChapChap">
      <EmptyState title="Page not found" message="That page is not available." />
    </AppShell>
  );
}
