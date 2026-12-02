import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ModerationQueue } from '@/src/components/safety/ModerationQueue';
import type { ModerationRepository } from '@/src/moderation/repository';

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import('react')>('react');
    React.useEffect(callback, [callback]);
  },
}));
const reportId = '00000000-0000-4000-8000-000000000111';
function repo(allowed: boolean): jest.Mocked<ModerationRepository> {
  return { amIModerator: jest.fn().mockResolvedValue(allowed),
    listReports: jest.fn().mockResolvedValue([{ reportId, targetType: 'post', category: 'spam', details: null, subjectUserId: '00000000-0000-4000-8000-000000000112' }]),
    inspect: jest.fn().mockResolvedValue({ targetType: 'post', body: 'Reported text' }), review: jest.fn().mockResolvedValue(undefined) };
}
function screen(repository: ModerationRepository) {
  return render(<SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } }}><ModerationQueue mode="supabase" onBack={jest.fn()} repository={repository} /></SafeAreaProvider>);
}
it('does not request the queue when the server denies moderator access', async () => {
  const repository = repo(false); const ui = await screen(repository);
  expect(await ui.findByText('Moderation is not available for this account.')).toBeTruthy();
  expect(repository.listReports).not.toHaveBeenCalled();
});
it('requires confirmation before sending an audited review decision', async () => {
  const repository = repo(true); const ui = await screen(repository);
  await fireEvent.press(await ui.findByRole('button', { name: 'Inspect content' }));
  expect(await ui.findByText('Reported text')).toBeTruthy();
  await fireEvent.press(ui.getByRole('button', { name: 'Suspend User' }));
  expect(repository.review).not.toHaveBeenCalled();
  await fireEvent.press(ui.getByRole('button', { name: 'Confirm action' }));
  await waitFor(() => expect(repository.review).toHaveBeenCalledWith(reportId, 'suspend_account'));
  expect(await ui.findByText('No open reports.')).toBeTruthy();
});
it('warns when the queue might be truncated instead of presenting it as complete', async () => {
  const repository = repo(true);
  repository.listReports.mockResolvedValue(Array.from({ length: 50 }, (_, i) => ({
    reportId: `report-${i}`, targetType: 'post', category: 'spam', details: null, subjectUserId: null,
  })));
  const ui = await screen(repository);
  expect(await ui.findByText(/Only the first 50 reports are shown/)).toBeTruthy();
});
it('clears sensitive queue content when an action fails and requires a fresh access check', async () => {
  const repository = repo(true);
  repository.inspect.mockRejectedValueOnce(new Error('access revoked'));
  repository.amIModerator.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
  const ui = await screen(repository);
  await fireEvent.press(await ui.findByRole('button', { name: 'Inspect content' }));
  expect(await ui.findByText(/Refresh to check access/)).toBeTruthy();
  expect(ui.queryByText('post · spam')).toBeNull();
  await fireEvent.press(ui.getByRole('button', { name: 'Refresh' }));
  expect(await ui.findByText('Moderation is not available for this account.')).toBeTruthy();
  expect(repository.listReports).toHaveBeenCalledTimes(1);
});
