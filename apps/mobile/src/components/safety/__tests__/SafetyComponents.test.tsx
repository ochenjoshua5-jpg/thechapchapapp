import type { ReactNode } from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { BlockConfirmation } from '@/src/components/safety/BlockConfirmation';
import { ReportSheet } from '@/src/components/safety/ReportSheet';
import { SafetyCentre } from '@/src/components/safety/SafetyCentre';
import type { SafetyRepository } from '@/src/safety/types';

jest.mock('expo-router', () => ({
  useFocusEffect: (callback: () => void | (() => void)) => {
    const React = jest.requireActual<typeof import('react')>('react');
    React.useEffect(callback, [callback]);
  },
}));


const target = {
  type: 'post' as const,
  id: '00000000-0000-4000-8000-000000000901',
  label: 'this campus post',
};

function makeSafetyRepository(): SafetyRepository {
  return {
    getTargetCapabilities: jest.fn().mockResolvedValue({ canBlock: true }),
    createReport: jest.fn().mockResolvedValue({
      reportId: '00000000-0000-4000-8000-000000000991',
      status: 'open',
      createdAt: '2026-11-29T12:00:00.000Z',
      blocked: true,
    }),
    blockTarget: jest.fn().mockResolvedValue({ blocked: true }),
    unblockUser: jest.fn().mockResolvedValue({ unblocked: true }),
    getMySafetyCentre: jest.fn().mockResolvedValue({ reports: [], blockedUsers: [] }),
  };
}

async function renderWithSafeArea(children: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 800 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      {children}
    </SafeAreaProvider>,
  );
}

describe('Safety Centre components', () => {
  it('submits a bounded report reason and optional block, then confirms without exposing evidence', async () => {
    const repository = makeSafetyRepository();
    const onSubmitted = jest.fn();
    const { findByRole, findByText, getByLabelText, getByRole } = await renderWithSafeArea(
      <ReportSheet
        mode="demo"
        onClose={jest.fn()}
        onSubmitted={onSubmitted}
        repository={repository}
        target={target}
        visible
      />,
    );

    await fireEvent.press(getByRole('radio', { name: /Harassment/i }));
    await fireEvent.changeText(getByLabelText('Additional report details'), 'A short private example.');
    await fireEvent.press(getByRole('checkbox', { name: 'Also block this person' }));
    await fireEvent.press(getByRole('button', { name: 'Submit report' }));

    expect(await findByRole('header', { name: 'Report recorded' })).toBeTruthy();
    expect(await findByText(/not sent to a moderator/i)).toBeTruthy();
    expect(await findByText(/also blocked/i)).toBeTruthy();
    expect(onSubmitted).toHaveBeenCalledWith(true);
    expect(repository.createReport).toHaveBeenCalledWith({
      target,
      category: 'harassment',
      details: 'A short private example.',
      blockSubject: true,
    });
  });

  it('confirms blocking and leaves the action available to retry after failure', async () => {
    const repository = makeSafetyRepository();
    const onBlocked = jest.fn();
    const { findByRole, findByText, getByRole, queryByText } = await renderWithSafeArea(
      <BlockConfirmation
        displayName="Ari Example"
        onBlocked={onBlocked}
        onCancel={jest.fn()}
        repository={repository}
        target={target}
        visible
      />,
    );

    await fireEvent.press(getByRole('button', { name: 'Block person' }));
    expect(await findByRole('header', { name: 'Person blocked' })).toBeTruthy();
    expect(repository.blockTarget).toHaveBeenCalledWith(target);
    expect(onBlocked).toHaveBeenCalledTimes(1);

    (repository.blockTarget as jest.Mock)
      .mockRejectedValueOnce(new Error('untrusted database detail'))
      .mockResolvedValueOnce({ blocked: true });
    await fireEvent.press(getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(getByRole('header', { name: 'Block Ari Example?' })).toBeTruthy());
    await fireEvent.press(getByRole('button', { name: 'Block person' }));
    expect(await findByText('This person could not be blocked. Check your connection and try again.')).toBeTruthy();
    expect(queryByText('untrusted database detail')).toBeNull();

    await fireEvent.press(getByRole('button', { name: 'Block person' }));
    expect(await findByRole('header', { name: 'Person blocked' })).toBeTruthy();
    expect(onBlocked).toHaveBeenCalledTimes(2);
  });

  it('keeps reporter status private and refreshes after unblocking a person', async () => {
    const repository = makeSafetyRepository();
    (repository.getMySafetyCentre as jest.Mock)
      .mockResolvedValueOnce({
        reports: [{
          reportId: '00000000-0000-4000-8000-000000000991',
          status: 'open',
          createdAt: '2026-11-29T12:00:00.000Z',
          updatedAt: '2026-11-29T12:00:00.000Z',
          details: 'secret evidence must not render',
        }],
        blockedUsers: [{ userId: '00000000-0000-4000-8000-000000000005', displayName: 'Ari Example' }],
      })
      .mockResolvedValueOnce({ reports: [], blockedUsers: [] });
    const { findByRole, findByText, getByRole, queryByText } = await renderWithSafeArea(
      <SafetyCentre mode="demo" onBack={jest.fn()} repository={repository} />,
    );

    expect(await findByRole('header', { name: 'Safety Centre' })).toBeTruthy();
    expect(await findByText('Open')).toBeTruthy();
    expect(await findByText('Ari Example')).toBeTruthy();
    expect(queryByText('secret evidence must not render')).toBeNull();
    expect(await findByText(/We cannot promise a response time/i)).toBeTruthy();
    expect(queryByText('ochenjoshua5@gmail.com')).toBeNull();
    expect(await findByText(/A support email has not been configured/)).toBeTruthy();
    expect(await findByText(/Demo reports and blocks are stored on this device only/)).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Unblock Ari Example' }));
    expect(await findByText('This person has been unblocked.')).toBeTruthy();
    expect(await findByText('Your block list is empty.')).toBeTruthy();
    expect(repository.unblockUser).toHaveBeenCalledWith('00000000-0000-4000-8000-000000000005');
    await waitFor(() => expect(repository.getMySafetyCentre).toHaveBeenCalledTimes(2));
  });
});
