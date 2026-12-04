import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ModerationQueue } from '@/src/components/safety/ModerationQueue';
import type { ModerationRepository, ReviewReport } from '@/src/moderation/repository';

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import('react')>('react');
    React.useEffect(callback, [callback]);
  },
}));

const reportId = '00000000-0000-4000-8000-000000000111';
const subjectUserId = '00000000-0000-4000-8000-000000000112';
const profileReportId = '00000000-0000-4000-8000-000000000113';

const postReport: ReviewReport = { reportId, targetType: 'post', category: 'spam', details: null, subjectUserId };

function repo(allowed: boolean): jest.Mocked<ModerationRepository> {
  return {
    amIModerator: jest.fn().mockResolvedValue(allowed),
    listReports: jest.fn().mockResolvedValue({ reports: [postReport], hasMore: false, nextCursor: null }),
    inspect: jest.fn().mockResolvedValue({ targetType: 'post', body: 'Reported text', profile: null }),
    review: jest.fn().mockResolvedValue(undefined),
  };
}

function screen(repository: ModerationRepository) {
  return render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } }}>
      <ModerationQueue mode="supabase" onBack={jest.fn()} repository={repository} />
    </SafeAreaProvider>,
  );
}

describe('ModerationQueue', () => {
  it('does not request the queue when the server denies moderator access', async () => {
    const repository = repo(false);
    const ui = await screen(repository);

    expect(await ui.findByText('Moderation is not available for this account.')).toBeTruthy();
    expect(repository.listReports).not.toHaveBeenCalled();
  });

  it('requires confirmation before sending an audited review decision', async () => {
    const repository = repo(true);
    const ui = await screen(repository);

    await fireEvent.press(await ui.findByRole('button', { name: 'Inspect content' }));
    expect(await ui.findByText('Reported text')).toBeTruthy();
    await fireEvent.press(ui.getByRole('button', { name: 'Suspend User' }));
    expect(repository.review).not.toHaveBeenCalled();
    await fireEvent.press(ui.getByRole('button', { name: 'Confirm action' }));
    await waitFor(() => expect(repository.review).toHaveBeenCalledWith(reportId, 'suspend_account'));
    expect(await ui.findByText('No reports match these filters.')).toBeTruthy();
  });

  it('no longer shows the 50-report cap warning, and pages in with Load more', async () => {
    const repository = repo(true);
    repository.listReports
      .mockResolvedValueOnce({ reports: [postReport], hasMore: true, nextCursor: { createdAt: '2026-11-01T10:00:00.000Z', reportId } })
      .mockResolvedValueOnce({ reports: [{ ...postReport, reportId: profileReportId, targetType: 'profile' }], hasMore: false, nextCursor: null });
    const ui = await screen(repository);

    expect(ui.queryByText(/Only the first 50 reports/)).toBeNull();
    await fireEvent.press(await ui.findByRole('button', { name: 'Load more reports' }));
    await waitFor(() => expect(repository.listReports).toHaveBeenLastCalledWith(expect.objectContaining({
      status: 'open',
      cursor: { createdAt: '2026-11-01T10:00:00.000Z', reportId },
    })));
    expect(await ui.findByRole('button', { name: 'Inspect profile' })).toBeTruthy();
    expect(ui.queryByRole('button', { name: 'Load more reports' })).toBeNull();
  });

  it('applies status and type filters from the server and restarts from the first page', async () => {
    const repository = repo(true);
    const ui = await screen(repository);

    await fireEvent.press(await ui.findByRole('button', { name: 'Show dismissed reports' }));
    await waitFor(() => expect(repository.listReports).toHaveBeenLastCalledWith(expect.objectContaining({
      status: 'dismissed',
      targetType: null,
      cursor: null,
    })));

    await fireEvent.press(ui.getByRole('button', { name: 'Filter reports: profiles' }));
    await waitFor(() => expect(repository.listReports).toHaveBeenLastCalledWith(expect.objectContaining({
      status: 'dismissed',
      targetType: 'profile',
      cursor: null,
    })));
  });

  it('shows the subject profile fields without any private profile data', async () => {
    const repository = repo(true);
    repository.listReports.mockResolvedValue({ reports: [{ ...postReport, reportId: profileReportId, targetType: 'profile' }], hasMore: false, nextCursor: null });
    repository.inspect.mockResolvedValue({
      targetType: 'profile',
      body: null,
      profile: { userId: subjectUserId, displayName: 'Ari', campusSlug: null, accountStatus: 'active' },
    });
    const ui = await screen(repository);

    await fireEvent.press(await ui.findByRole('button', { name: 'Inspect profile' }));
    expect(await ui.findByText('Ari · Open community · active')).toBeTruthy();
    expect(ui.queryByText(/@|email/i)).toBeNull();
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
});
