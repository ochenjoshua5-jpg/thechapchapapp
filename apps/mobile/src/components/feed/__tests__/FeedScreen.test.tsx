import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { OnboardingRepository } from '@/src/onboarding/types';
import { FeedScreen, getUgcComposerDraftKey } from '@/src/components/feed/FeedScreen';
import type { KeyValueStorage } from '@/src/auth/storage';
import { UgcFailure } from '@/src/ugc/errors';
import type { CampusFeedItem, UgcRepository, UgcWriteResult } from '@/src/ugc/types';

class MemoryStorage implements KeyValueStorage {
  private readonly values = new Map<string, string>();

  async getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  async setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  async removeItem(key: string) {
    this.values.delete(key);
  }
}

const composerDraftKey = getUgcComposerDraftKey('demo-user')!;

const textPost: CampusFeedItem = {
  id: '00000000-0000-4000-8000-000000000401',
  kind: 'text',
  body: 'A post about campus life.',
  createdAt: '2026-11-29T09:15:00.000Z',
  moderationState: 'approved',
  options: [],
};
const pollPost: CampusFeedItem = {
  id: '00000000-0000-4000-8000-000000000402',
  kind: 'poll',
  body: 'Which subject would you like to review?',
  createdAt: '2026-11-29T08:30:00.000Z',
  moderationState: 'approved',
  options: [
    { id: '00000000-0000-4000-8000-000000000403', position: 1, text: 'Mathematics' },
    { id: '00000000-0000-4000-8000-000000000404', position: 2, text: 'Biology' },
  ],
};

function makeRepository(items: CampusFeedItem[] = [textPost, pollPost]) {
  const repository: UgcRepository = {
    getCampusFeed: jest.fn().mockResolvedValue({ items, nextCursor: null }),
    getMySubmissions: jest.fn().mockResolvedValue([]),
    createPost: jest.fn().mockResolvedValue({
      postId: '00000000-0000-4000-8000-000000000405',
      moderationState: 'pending',
      createdAt: '2026-11-29T10:00:00.000Z',
      idempotent: false,
    }),
    createPoll: jest.fn().mockResolvedValue({
      postId: '00000000-0000-4000-8000-000000000406',
      moderationState: 'pending',
      createdAt: '2026-11-29T10:00:00.000Z',
      idempotent: false,
    }),
    reactToPost: jest.fn().mockResolvedValue({ id: '00000000-0000-4000-8000-000000000407', idempotent: false }),
    voteInPoll: jest.fn().mockResolvedValue({ id: '00000000-0000-4000-8000-000000000408', idempotent: false }),
    listReplies: jest.fn().mockResolvedValue({ replies: [], hasMore: false, nextCursor: null }),
    createReply: jest.fn().mockResolvedValue({ replyId: '00000000-0000-4000-8000-000000000409', createdAt: '2026-11-29T10:05:00.000Z', idempotent: false }),
    deleteMyReply: jest.fn().mockResolvedValue(undefined),
    uploadPostPhoto: jest.fn().mockResolvedValue('00000000-0000-4000-8000-000000000410/00000000-0000-4000-8000-000000000411.jpg'),
    createPhotoPost: jest.fn().mockResolvedValue({ postId: '00000000-0000-4000-8000-000000000412', moderationState: 'pending', createdAt: '2026-11-29T10:06:00.000Z', idempotent: false }),
    getPostMediaUrl: jest.fn().mockResolvedValue(null),
  };
  return repository;
}

const onboarding = {
  mode: 'demo',
  configurationNotice: null,
  getState: jest.fn().mockResolvedValue({ campusSlug: 'namugongo' }),
} as unknown as OnboardingRepository;

async function renderFeed(repository: UgcRepository, storage = new MemoryStorage()) {
  const rendered = await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, right: 0, bottom: 24, left: 0 } }}>
      <FeedScreen
        backendMode="demo"
        onboarding={onboarding}
        repository={repository}
        storage={storage}
        userId="demo-user"
      />
    </SafeAreaProvider>,
  );
  return { storage, ...rendered };
}

describe('FeedScreen', () => {
  it('keeps composer drafts scoped to the active user', () => {
    expect(getUgcComposerDraftKey('user-a')).not.toBe(getUgcComposerDraftKey('user-b'));
    expect(getUgcComposerDraftKey('')).toBeNull();
  });

  it('hides a mixed page if the repository ever returns pending content', async () => {
    const unapproved = { ...textPost, id: '00000000-0000-4000-8000-000000000409', body: 'This must stay private.', moderationState: 'pending' };
    const repository = makeRepository([textPost, unapproved as unknown as CampusFeedItem]);
    const { findByText, queryByText } = await renderFeed(repository);

    expect(await findByText('Unapproved content was hidden. Refresh the feed to try again.')).toBeTruthy();
    expect(queryByText('This must stay private.')).toBeNull();
    expect(queryByText('A post about campus life.')).toBeNull();
  });

  it('renders each approved ID once when the initial page repeats a post', async () => {
    const repository = makeRepository([textPost, textPost, pollPost, pollPost]);
    const { findByText, getAllByText } = await renderFeed(repository);

    await findByText(textPost.body);
    expect(getAllByText(textPost.body)).toHaveLength(1);
    expect(getAllByText(pollPost.body)).toHaveLength(1);
  });

  it('deduplicates IDs across pages and within a later page', async () => {
    const repository = makeRepository();
    (repository.getCampusFeed as jest.Mock)
      .mockResolvedValueOnce({ items: [textPost], nextCursor: 'page-two' })
      .mockResolvedValue({ items: [textPost, pollPost, pollPost], nextCursor: null });
    const { findByText, findByRole, getAllByText } = await renderFeed(repository);

    await findByText(textPost.body);
    const button = await findByRole('button', { name: 'Load more posts' });
    await fireEvent.press(button);
    await findByText(pollPost.body);
    expect(getAllByText(textPost.body)).toHaveLength(1);
    expect(getAllByText(pollPost.body)).toHaveLength(1);
  });

  it('refreshes from the first page after a non-advancing cursor', async () => {
    const repository = makeRepository();
    (repository.getCampusFeed as jest.Mock)
      .mockResolvedValueOnce({ items: [textPost], nextCursor: 'stuck' })
      .mockResolvedValueOnce({ items: [pollPost], nextCursor: 'stuck' })
      .mockResolvedValueOnce({ items: [pollPost], nextCursor: null });
    const { findByText, findByRole, queryByText } = await renderFeed(repository);
    await findByText(textPost.body);
    await fireEvent.press(await findByRole('button', { name: 'Load more posts' }));
    await findByText('The next page did not advance. Refresh the feed to try again.');
    expect(queryByText(pollPost.body)).toBeNull();
    await fireEvent.press(await findByRole('button', { name: 'Refresh feed' }));
    await findByText(pollPost.body);
    expect(repository.getCampusFeed).toHaveBeenNthCalledWith(3, null, 20);
  });

  it('hides an unapproved later page and preserves previously loaded content', async () => {
    const unapproved = { ...pollPost, moderationState: 'rejected' } as unknown as CampusFeedItem;
    const repository = makeRepository();
    (repository.getCampusFeed as jest.Mock)
      .mockResolvedValueOnce({ items: [textPost], nextCursor: 'page-two' })
      .mockResolvedValueOnce({ items: [unapproved], nextCursor: null });
    const { findByText, findByRole, queryByText, getByText } = await renderFeed(repository);
    await findByText(textPost.body);
    await fireEvent.press(await findByRole('button', { name: 'Load more posts' }));
    await findByText('Unapproved content was hidden. Refresh the feed to try again.');
    expect(getByText(textPost.body)).toBeTruthy();
    expect(queryByText(pollPost.body)).toBeNull();
  });

  it('shows an offline banner and retries the feed successfully', async () => {
    const repository = makeRepository();
    (repository.getCampusFeed as jest.Mock)
      .mockRejectedValueOnce(new UgcFailure('BACKEND_UNAVAILABLE', 'Campus feed is offline.', true))
      .mockResolvedValueOnce({ items: [textPost], nextCursor: null });
    const { findByRole, findByText, getByRole } = await renderFeed(repository);

    expect(await findByRole('alert', { name: 'The campus feed could not connect. You may be offline.' })).toBeTruthy();
    expect(await findByText('Campus feed is offline.')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Try again' }));
    expect(await findByText(textPost.body)).toBeTruthy();
    expect(repository.getCampusFeed).toHaveBeenCalledTimes(2);
  });

  it('shows a rejected status from the private author-only submission list', async () => {
    const repository = makeRepository();
    (repository.getMySubmissions as jest.Mock).mockResolvedValue([{
      id: '00000000-0000-4000-8000-000000000411',
      kind: 'text',
      body: 'A post not approved for the feed.',
      createdAt: '2026-11-29T09:00:00.000Z',
      moderationState: 'rejected',
    }]);
    const { findByRole, findByText, getByRole, queryByText } = await renderFeed(repository);

    expect(await findByRole('alert', { name: 'Your post was not approved. It is not shown in the public feed.' })).toBeTruthy();
    expect(await findByText('A post about campus life.')).toBeTruthy();
    expect(queryByText('A post not approved for the feed.')).toBeNull();
    await fireEvent.press(getByRole('button', { name: 'Check status' }));
    await waitFor(() => expect(repository.getMySubmissions).toHaveBeenCalledTimes(2));
  });

  it('filters to polls, supports accessible voting and a safe reaction, and offers a report entry point', async () => {
    const repository = makeRepository();
    const { findByRole, getByRole, queryByText, findByText, getByText } = await renderFeed(repository);

    await findByText('A post about campus life.');
    expect(queryByText('Text and polls appear in your local test feed.')).toBeTruthy();
    await fireEvent.press(getByRole('button', { name: 'Polls' }));
    expect(queryByText('A post about campus life.')).toBeNull();
    expect(getByRole('radio', { name: 'Vote for Mathematics' })).toBeTruthy();

    await fireEvent.press(getByRole('radio', { name: 'Vote for Mathematics' }));
    await waitFor(() => expect(repository.voteInPoll).toHaveBeenCalledTimes(1));
    expect(await findByRole('radio', { name: 'You voted for Mathematics' })).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Support post' }));
    await waitFor(() => expect(repository.reactToPost).toHaveBeenCalledTimes(1));
    expect(await findByRole('button', { name: 'Support saved' })).toBeTruthy();

    await fireEvent.press(getByRole('button', { name: 'Report post' }));
    expect(await findByText('Report this campus post')).toBeTruthy();
    expect(getByRole('radio', { name: /Spam/i })).toBeTruthy();
    expect(getByText(/only you can see your report status/i)).toBeTruthy();
    expect(getByText(/no response time is guaranteed/i)).toBeTruthy();
    expect(getByText(/for immediate danger, contact local emergency services or a trusted adult/i)).toBeTruthy();
    expect(getByText(/your report is saved only on this device and is not sent to a moderator/i)).toBeTruthy();
  });

  it('creates a text post with a retry key and shows its private pending author state', async () => {
    const repository = makeRepository();
    const storage = new MemoryStorage();
    const { findByText, getByRole, getByLabelText, queryByText, getByText } = await renderFeed(repository, storage);

    await findByText('A post about campus life.');
    await fireEvent.press(getByRole('button', { name: 'Create a text post or poll' }));
    await fireEvent.press(getByRole('button', { name: 'Text post' }));
    await fireEvent.changeText(getByLabelText('Post text'), 'A new post that stays pending.');
    await fireEvent.press(getByRole('button', { name: 'Submit post' }));

    expect(await findByText('Your post is pending review')).toBeTruthy();
    expect(getByText('It is private and will not appear in the public feed unless approved.')).toBeTruthy();
    expect(queryByText('A new post that stays pending.')).toBeNull();
    expect(repository.createPost).toHaveBeenCalledWith({
      body: 'A new post that stays pending.',
      idempotencyKey: expect.stringMatching(/^[0-9a-f-]{36}$/i),
    });
    await waitFor(async () => expect(await storage.getItem(composerDraftKey)).toBeNull());
  });

  it('keeps submit pending and ignores a duplicate press while the write is unresolved', async () => {
    const repository = makeRepository();
    let resolveCreatePost: ((result: UgcWriteResult) => void) | undefined;
    (repository.createPost as jest.Mock).mockImplementation(() => new Promise<UgcWriteResult>((resolve) => {
      resolveCreatePost = resolve;
    }));
    const { findByText, getByRole, getByLabelText, getByTestId } = await renderFeed(repository);

    await findByText('A post about campus life.');
    await fireEvent.press(getByRole('button', { name: 'Create a text post or poll' }));
    await fireEvent.press(getByRole('button', { name: 'Text post' }));
    await fireEvent.changeText(getByLabelText('Post text'), 'Only send this once.');
    await fireEvent.press(getByRole('button', { name: 'Submit post' }));

    await waitFor(() => {
      expect(getByTestId('composer-submit-button').props.accessibilityState)
        .toMatchObject({ disabled: true, busy: true });
      expect(repository.createPost).toHaveBeenCalledTimes(1);
    });
    await fireEvent.press(getByTestId('composer-submit-button'));
    expect(repository.createPost).toHaveBeenCalledTimes(1);
    expect(resolveCreatePost).toBeDefined();
    resolveCreatePost?.({
      postId: '00000000-0000-4000-8000-000000000410',
      moderationState: 'pending',
      createdAt: '2026-11-29T10:10:00.000Z',
      idempotent: false,
    });
    expect(await findByText('Your post is pending review')).toBeTruthy();
  });

  it('keeps the same draft and idempotency key after a retryable failure', async () => {
    const repository = makeRepository();
    (repository.createPost as jest.Mock)
      .mockRejectedValueOnce(new UgcFailure('BACKEND_UNAVAILABLE', 'Campus posts are unavailable right now. Try again shortly.', true))
      .mockResolvedValueOnce({
        postId: '00000000-0000-4000-8000-000000000410',
        moderationState: 'pending',
        createdAt: '2026-11-29T10:10:00.000Z',
        idempotent: true,
      });
    const storage = new MemoryStorage();
    const { findByRole, findByText, getByRole, getByLabelText } = await renderFeed(repository, storage);

    await findByText('A post about campus life.');
    await fireEvent.press(getByRole('button', { name: 'Create a text post or poll' }));
    await fireEvent.press(getByRole('button', { name: 'Text post' }));
    await fireEvent.changeText(getByLabelText('Post text'), 'Retry this exact draft.');
    await fireEvent.press(getByRole('button', { name: 'Submit post' }));

    await findByText('Campus posts are unavailable right now. Try again shortly.');
    const retryDraft = JSON.parse((await storage.getItem(composerDraftKey)) ?? 'null') as { idempotencyKey: string };
    expect(retryDraft.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/i);
    await fireEvent.press(getByRole('button', { name: 'Retry safely' }));
    expect(await findByRole('alert', { name: 'Your post is pending review. It is private and will not appear in the public feed unless approved.' })).toBeTruthy();

    const calls = (repository.createPost as jest.Mock).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0]?.[0].idempotencyKey).toBe(calls[1]?.[0].idempotencyKey);
  });

  it('explains that the campus filter is profile-bound and does not show other campuses', async () => {
    const { findByText, getByRole } = await renderFeed(makeRepository());
    await findByText('A post about campus life.');

    await fireEvent.press(getByRole('button', { name: 'Campus filter: Namugongo' }));
    expect(await findByText('Your feed is limited to approved content from Namugongo. The campus is set by your account and cannot be switched to another campus here.')).toBeTruthy();
  });
});
