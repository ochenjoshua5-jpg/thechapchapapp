import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ConnectionFailure } from '@/src/connections/errors';
import type {
  CommunityConnectionSnapshot,
  CommunityConnectionsRepository,
} from '@/src/connections/types';
import { MukwanosScreen } from '@/src/components/MukwanosScreen';

const requestId = '00000000-0000-4000-8000-000000000121';
const ariId = '00000000-0000-4000-8000-000000000122';
const kitoId = '00000000-0000-4000-8000-000000000123';
const createdAt = '2026-11-29T12:00:00.000Z';

const initialSnapshot: CommunityConnectionSnapshot = {
  accepted: [],
  incoming: [{ requestId, userId: ariId, displayName: 'Ari Example', createdAt }],
  outgoing: [],
  candidates: [{ userId: kitoId, displayName: 'Kito Sample' }],
};

function makeRepository(initial: CommunityConnectionSnapshot = initialSnapshot) {
  let snapshot = structuredClone(initial);
  const getConnections = jest.fn(async () => structuredClone(snapshot));
  const requestConnection = jest.fn(async ({ targetUserId }: { targetUserId: string }) => {
    snapshot = {
      ...snapshot,
      candidates: snapshot.candidates.filter((candidate) => candidate.userId !== targetUserId),
      outgoing: [...snapshot.outgoing, {
        requestId: '00000000-0000-4000-8000-000000000124',
        userId: targetUserId,
        displayName: 'Kito Sample',
        createdAt,
      }],
    };
    return { requestId: '00000000-0000-4000-8000-000000000124', status: 'pending' as const, idempotent: false };
  });
  const acceptRequest = jest.fn(async ({ requestId: id }: { requestId: string }) => {
    const incoming = snapshot.incoming.find((entry) => entry.requestId === id);
    if (incoming) {
      snapshot = {
        ...snapshot,
        incoming: snapshot.incoming.filter((entry) => entry.requestId !== id),
        accepted: [...snapshot.accepted, incoming],
      };
    }
    return { requestId: id, status: 'accepted' as const, idempotent: false };
  });
  const rejectRequest = jest.fn(async ({ requestId: id }: { requestId: string }) => {
    snapshot = { ...snapshot, incoming: snapshot.incoming.filter((entry) => entry.requestId !== id) };
    return { requestId: id, status: 'rejected' as const, idempotent: false };
  });
  const repository: CommunityConnectionsRepository = {
    getConnections,
    requestConnection,
    acceptRequest,
    rejectRequest,
  };
  return { repository, getConnections, requestConnection, acceptRequest, rejectRequest };
}

async function renderScreen(repository: CommunityConnectionsRepository) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 800 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <MukwanosScreen repository={repository} />
    </SafeAreaProvider>,
  );
}

// VirtualizedList schedules a batched cell update after interactions. Let it
// settle inside React's test boundary before the next test starts.
afterEach(async () => {
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 100)); });
});

describe('Mukwanos community connections screen', () => {
  it('defines Mukwanos as accepted community connections and uses non-romantic wording', async () => {
    const { repository } = makeRepository();
    const { findByText, findByRole, queryByText } = await renderScreen(repository);

    expect(await findByRole('header', { name: 'Mukwanos' })).toBeTruthy();
    expect(await findByRole('header', { name: 'Your Mukwanos' })).toBeTruthy();
    expect(await findByText('No Mukwanos yet')).toBeTruthy();
    expect(await findByRole('header', { name: 'Requests to you' })).toBeTruthy();
    expect(await findByRole('button', { name: 'Accept community request from Ari Example' })).toBeTruthy();
    expect(await findByRole('button', { name: 'Decline community request from Ari Example' })).toBeTruthy();
    expect(await findByRole('button', { name: 'Send community request to Kito Sample' })).toBeTruthy();
    expect(queryByText(/dating|romantic|match/i)).toBeNull();
    expect(queryByText(/last message|online now|active now/i)).toBeNull();
  });

  it('accepts a received request and moves the person into the Mukwanos list', async () => {
    const { repository, acceptRequest, getConnections } = makeRepository();
    const { findByText, findByRole, queryByRole } = await renderScreen(repository);
    const acceptButton = await findByRole('button', { name: 'Accept community request from Ari Example' });

    await fireEvent.press(acceptButton);

    expect(acceptRequest).toHaveBeenCalledWith(expect.objectContaining({ requestId }));
    expect(await findByText('Community request accepted.')).toBeTruthy();
    expect(await findByText('Accepted community connection')).toBeTruthy();
    expect(queryByRole('button', { name: 'Accept community request from Ari Example' })).toBeNull();
    expect(getConnections).toHaveBeenCalledTimes(2);
  });

  it('declines an incoming request without adding it to the accepted list', async () => {
    const { repository, rejectRequest } = makeRepository();
    const { findByText, findByRole, queryByText } = await renderScreen(repository);
    const declineButton = await findByRole('button', { name: 'Decline community request from Ari Example' });

    await fireEvent.press(declineButton);

    expect(rejectRequest).toHaveBeenCalledWith(expect.objectContaining({ requestId }));
    expect(await findByText('Community request declined.')).toBeTruthy();
    expect(queryByText('Ari Example')).toBeNull();
    expect(await findByText('No Mukwanos yet')).toBeTruthy();
  });

  it('sends an explicit request and shows it as pending rather than as an accepted connection', async () => {
    const { repository, requestConnection } = makeRepository();
    const { findByText, findByRole, queryByText } = await renderScreen(repository);
    const sendButton = await findByRole('button', { name: 'Send community request to Kito Sample' });

    await fireEvent.press(sendButton);

    expect(requestConnection).toHaveBeenCalledWith(expect.objectContaining({ targetUserId: kitoId, idempotencyKey: expect.any(String) }));
    expect(await findByText('Community request sent.')).toBeTruthy();
    expect(await findByRole('header', { name: 'Sent requests' })).toBeTruthy();
    expect(await findByText('Request sent · Waiting for a response')).toBeTruthy();
    expect(queryByText('Kito Sample')).toBeTruthy();
    expect(queryByText('Accepted community connection')).toBeNull();
  });

  it('shows an explicit Mukwanos empty state and a candidate empty state', async () => {
    const empty: CommunityConnectionSnapshot = { accepted: [], incoming: [], outgoing: [], candidates: [] };
    const { repository } = makeRepository(empty);
    const { findByText, getByText } = await renderScreen(repository);

    expect(await findByText('No Mukwanos yet')).toBeTruthy();
    expect(getByText('When a community connection request is accepted, that person will appear here.')).toBeTruthy();
    expect(getByText('No people to connect with yet')).toBeTruthy();
  });

  it('keeps a failed initial load distinct from a real empty list and offers retry', async () => {
    const { repository } = makeRepository();
    let attempt = 0;
    repository.getConnections = jest.fn(async () => {
      attempt += 1;
      if (attempt === 1) throw new ConnectionFailure('BACKEND_UNAVAILABLE', 'Temporary connection problem.', true);
      return structuredClone(initialSnapshot);
    });
    const { findByText, findByRole, queryByText } = await renderScreen(repository);

    expect(await findByText('Connections could not be loaded')).toBeTruthy();
    expect(queryByText('No Mukwanos yet')).toBeNull();
    await fireEvent.press(await findByRole('button', { name: 'Retry connections' }));
    expect(await findByText('Ari Example')).toBeTruthy();
    expect(attempt).toBe(2);
  });

  it('reuses the same idempotency key after a network failure', async () => {
    const { repository } = makeRepository();
    const request = jest.fn()
      .mockRejectedValueOnce(new ConnectionFailure('BACKEND_UNAVAILABLE', 'Try again.', true))
      .mockResolvedValueOnce({ requestId, status: 'pending', idempotent: true });
    repository.requestConnection = request;
    const ui = await renderScreen(repository);
    const button = await ui.findByRole('button', { name: 'Send community request to Kito Sample' });
    await fireEvent.press(button);
    await ui.findByText('Request not completed');
    await fireEvent.press(button);
    await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
    expect(request.mock.calls[0]![0].idempotencyKey).toBe(request.mock.calls[1]![0].idempotencyKey);
  });

  it('prevents overlapping mutation actions while a request is still pending', async () => {
    const { repository } = makeRepository();
    let resolveRequest: ((value: { requestId: string; status: 'pending'; idempotent: false }) => void) | undefined;
    const requestMock = jest.fn(() => new Promise<{ requestId: string; status: 'pending'; idempotent: false }>((resolve) => {
      resolveRequest = resolve;
    }));
    repository.requestConnection = requestMock;
    const { findByRole, findByText } = await renderScreen(repository);
    const sendButton = await findByRole('button', { name: 'Send community request to Kito Sample' });

    await fireEvent.press(sendButton);
    await waitFor(() => expect(sendButton.props.accessibilityState).toMatchObject({ disabled: true, busy: true }));
    await fireEvent.press(sendButton);
    expect(requestMock).toHaveBeenCalledTimes(1);

    resolveRequest?.({ requestId: '00000000-0000-4000-8000-000000000124', status: 'pending', idempotent: false });
    expect(await findByText('Community request sent.')).toBeTruthy();
  });
});
