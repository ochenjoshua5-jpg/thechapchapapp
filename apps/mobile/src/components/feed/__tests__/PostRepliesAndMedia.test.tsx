import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { PostMedia } from '@/src/components/feed/PostMedia';
import { PostReplies } from '@/src/components/feed/PostReplies';
import { UgcFailure } from '@/src/ugc/errors';
import type { UgcRepository } from '@/src/ugc/types';

const postId = '00000000-0000-4000-8000-000000000101';
const ownReplyId = '00000000-0000-4000-8000-000000000201';

function makeRepository(overrides: Partial<UgcRepository> = {}): UgcRepository {
  return {
    getCampusFeed: jest.fn(),
    getMySubmissions: jest.fn(),
    createPost: jest.fn(),
    createPoll: jest.fn(),
    reactToPost: jest.fn(),
    voteInPoll: jest.fn(),
    listReplies: jest.fn().mockResolvedValue({
      replies: [{ id: ownReplyId, body: 'Mine', createdAt: '2026-11-29T12:00:00.000Z', authorLabel: 'Community member', isOwn: true }],
      hasMore: false,
      nextCursor: null,
    }),
    createReply: jest.fn().mockResolvedValue({ replyId: ownReplyId, createdAt: '2026-11-29T12:01:00.000Z', idempotent: false }),
    deleteMyReply: jest.fn().mockResolvedValue(undefined),
    uploadPostPhoto: jest.fn(),
    createPhotoPost: jest.fn(),
    getPostMediaUrl: jest.fn().mockResolvedValue(null),
    ...overrides,
  } as UgcRepository;
}

describe('PostReplies', () => {
  it('opens a paged list, sends a reply with a stable key, and deletes only the signed-in user reply', async () => {
    const repository = makeRepository();
    const { getByLabelText, getByRole, findByText, findByTestId, queryByText } = await render(
      <PostReplies postId={postId} repository={repository} />,
    );

    fireEvent.press(getByRole('button', { name: 'Show replies' }));
    expect(await findByText('Mine')).toBeTruthy();
    expect(repository.listReplies).toHaveBeenCalledWith(postId, null, 20);
    expect(getByRole('button', { name: 'Delete your reply' })).toBeTruthy();

    fireEvent.changeText(await findByTestId(`reply-input-${postId}`), 'Good luck with exams');
    await waitFor(() => expect(getByRole('button', { name: 'Send reply' })).toBeEnabled());
    fireEvent.press(getByRole('button', { name: 'Send reply' }));
    await waitFor(() => expect(repository.createReply).toHaveBeenCalledTimes(1));
    const firstKey = (repository.createReply as jest.Mock).mock.calls[0][0].idempotencyKey;
    expect(firstKey).toMatch(/^[0-9a-f-]{36}$/i);

    await waitFor(() => expect(getByRole('button', { name: 'Delete your reply' })).toBeTruthy());
    fireEvent.press(getByRole('button', { name: 'Delete your reply' }));
    await waitFor(() => expect(repository.deleteMyReply).toHaveBeenCalledWith(ownReplyId));
    await waitFor(() => expect(queryByText('Mine')).toBeNull());
    expect(getByLabelText('Reply text')).toBeTruthy();
  });

  it('keeps the typed reply and reuses its key after a failed send', async () => {
    const repository = makeRepository({
      createReply: jest.fn()
        .mockRejectedValueOnce(new UgcFailure('BACKEND_UNAVAILABLE', 'Replies are unavailable right now.', true))
        .mockResolvedValueOnce({ replyId: ownReplyId, createdAt: '2026-11-29T12:01:00.000Z', idempotent: true }),
    });
    const { getByRole, findByTestId, findByText, getByDisplayValue } = await render(
      <PostReplies postId={postId} repository={repository} />,
    );

    fireEvent.press(getByRole('button', { name: 'Show replies' }));
    fireEvent.changeText(await findByTestId(`reply-input-${postId}`), 'Retry me');
    await waitFor(() => expect(getByRole('button', { name: 'Send reply' })).toBeEnabled());
    fireEvent.press(getByRole('button', { name: 'Send reply' }));
    expect(await findByText('Replies are unavailable right now.')).toBeTruthy();
    expect(getByDisplayValue('Retry me')).toBeTruthy();

    await waitFor(() => expect(getByRole('button', { name: 'Send reply' })).toBeEnabled());
    fireEvent.press(getByRole('button', { name: 'Send reply' }));
    await waitFor(() => expect(repository.createReply).toHaveBeenCalledTimes(2));
    const keys = (repository.createReply as jest.Mock).mock.calls.map((call) => call[0].idempotencyKey);
    expect(keys[0]).toBe(keys[1]);
  });

  it('shows a retry control when the reply list cannot load', async () => {
    const repository = makeRepository({
      listReplies: jest.fn()
        .mockRejectedValueOnce(new UgcFailure('BACKEND_UNAVAILABLE', 'Replies could not be loaded right now.', true))
        .mockResolvedValueOnce({ replies: [], hasMore: false, nextCursor: null }),
    });
    const { getByRole, findByText } = await render(<PostReplies postId={postId} repository={repository} />);

    fireEvent.press(getByRole('button', { name: 'Show replies' }));
    expect(await findByText('Replies could not be loaded right now.')).toBeTruthy();
    fireEvent.press(getByRole('button', { name: 'Try loading replies again' }));
    expect(await findByText('No replies yet. Be the first to respond kindly.')).toBeTruthy();
  });
});

describe('PostMedia', () => {
  it('shows an accessible image when a signed URL is available', async () => {
    const repository = makeRepository({ getPostMediaUrl: jest.fn().mockResolvedValue('https://storage.example/photo.jpg') });
    const { findByLabelText } = await render(<PostMedia postId={postId} repository={repository} />);
    expect(await findByLabelText('Photo attached to this post')).toBeTruthy();
  });

  it('offers a retry when the photo cannot be loaded, then recovers', async () => {
    const repository = makeRepository({
      getPostMediaUrl: jest.fn()
        .mockRejectedValueOnce(new UgcFailure('BACKEND_UNAVAILABLE', 'This photo could not be loaded. Try again.', true))
        .mockResolvedValueOnce('https://storage.example/photo.jpg'),
    });
    const { findByText, getByRole, findByLabelText } = await render(<PostMedia postId={postId} repository={repository} />);

    expect(await findByText('This photo could not be loaded. Try again.')).toBeTruthy();
    fireEvent.press(getByRole('button', { name: 'Retry loading photo' }));
    expect(await findByLabelText('Photo attached to this post')).toBeTruthy();
  });
});
