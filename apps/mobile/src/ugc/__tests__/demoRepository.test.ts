import type { KeyValueStorage } from '@/src/auth/storage';
import { DemoUgcRepository, DEMO_UGC_STORAGE_KEY } from '@/src/ugc/demoRepository';
import { UgcFailure } from '@/src/ugc/errors';
import { createIdempotencyKey } from '@/src/ugc/idempotency';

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

const SAMPLE_POLL_ID = '00000000-0000-4000-8000-000000000202';
const SAMPLE_POLL_OPTION_ID = '00000000-0000-4000-8000-000000000203';

function makeRepository(storage = new MemoryStorage()) {
  return { storage, repository: new DemoUgcRepository(storage) };
}

describe('local demo UGC repository', () => {
  it('starts with synthetic approved text and poll fixtures and keeps all feed projections approved-only', async () => {
    const { repository } = makeRepository();
    const page = await repository.getCampusFeed();

    expect(page.items.map((item) => item.kind)).toEqual(['text', 'poll']);
    expect(page.items.every((item) => item.moderationState === 'approved')).toBe(true);
    expect(JSON.stringify(page)).not.toContain('authorUserId');
    expect(JSON.stringify(page)).not.toContain('campusSlug');
  });

  it('creates private pending text posts and replays an identical retry without a second item', async () => {
    const { storage, repository } = makeRepository();
    const idempotencyKey = createIdempotencyKey();

    const created = await repository.createPost({ body: 'A text post for review.', idempotencyKey });
    const replayed = await repository.createPost({ body: 'A text post for review.', idempotencyKey });
    const feed = await repository.getCampusFeed();

    expect(created).toMatchObject({ moderationState: 'pending', idempotent: false });
    expect(replayed).toEqual({ ...created, idempotent: true });
    expect(feed.items.some((item) => item.id === created.postId)).toBe(false);
    expect(await storage.getItem(DEMO_UGC_STORAGE_KEY)).not.toBeNull();
  });

  it('keeps an owner-only status projection for pending submissions', async () => {
    const { repository } = makeRepository();
    const created = await repository.createPost({
      body: 'A private draft awaiting review.',
      idempotencyKey: createIdempotencyKey(),
    });

    await expect(repository.getMySubmissions()).resolves.toEqual([
      expect.objectContaining({
        id: created.postId,
        body: 'A private draft awaiting review.',
        moderationState: 'pending',
      }),
    ]);
    const publicFeed = await repository.getCampusFeed();
    expect(publicFeed.items.some((item) => item.id === created.postId)).toBe(false);
  });

  it('creates polls with ordered options but never exposes their pending prompt or options publicly', async () => {
    const { repository } = makeRepository();
    const created = await repository.createPoll({
      prompt: 'Which topic should we review?',
      options: ['Science', 'Reading'],
      idempotencyKey: createIdempotencyKey(),
    });
    const feed = await repository.getCampusFeed();

    expect(created.moderationState).toBe('pending');
    expect(feed.items.some((item) => item.id === created.postId)).toBe(false);
  });

  it('supports idempotent reactions on approved sample posts and rejects pending targets', async () => {
    const { repository } = makeRepository();
    const idempotencyKey = createIdempotencyKey();
    const action = { postId: '00000000-0000-4000-8000-000000000201', reactionType: 'support' as const, idempotencyKey };
    const first = await repository.reactToPost(action);
    const retry = await repository.reactToPost(action);

    expect(first.idempotent).toBe(false);
    expect(retry).toEqual({ ...first, idempotent: true });

    const pending = await repository.createPost({ body: 'Pending post.', idempotencyKey: createIdempotencyKey() });
    await expect(repository.reactToPost({
      postId: pending.postId,
      reactionType: 'support',
      idempotencyKey: createIdempotencyKey(),
    })).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('supports immutable, idempotent poll votes and refuses a second vote with a different key', async () => {
    const { repository } = makeRepository();
    const idempotencyKey = createIdempotencyKey();
    const input = { postId: SAMPLE_POLL_ID, optionId: SAMPLE_POLL_OPTION_ID, idempotencyKey };
    const first = await repository.voteInPoll(input);
    const retry = await repository.voteInPoll(input);

    expect(first.idempotent).toBe(false);
    expect(retry).toEqual({ ...first, idempotent: true });
    await expect(repository.voteInPoll({ ...input, idempotencyKey: createIdempotencyKey() })).rejects.toMatchObject({
      code: 'CONFLICT',
    });
  });

  it('rejects reuse of a request key with a different payload', async () => {
    const { repository } = makeRepository();
    const idempotencyKey = createIdempotencyKey();
    await repository.createPost({ body: 'First payload.', idempotencyKey });

    await expect(repository.createPost({ body: 'A different payload.', idempotencyKey })).rejects.toMatchObject({
      code: 'CONFLICT',
      retryable: false,
    });
  });

  it('persists local demo state across repository instances and pages with a stable cursor', async () => {
    const { storage, repository } = makeRepository();
    await repository.createPost({ body: 'Persisted private post.', idempotencyKey: createIdempotencyKey() });

    const nextRepository = new DemoUgcRepository(storage);
    const first = await nextRepository.getCampusFeed(null, 1);
    const second = await nextRepository.getCampusFeed(first.nextCursor, 1);

    expect(first.items).toHaveLength(1);
    expect(second.items).toHaveLength(1);
    expect(first.items[0]?.id).not.toBe(second.items[0]?.id);
    expect(first.nextCursor).not.toBeNull();
    expect(second.nextCursor).toBeNull();
  });

  it('rejects malformed cursors and oversized feed pages', async () => {
    const { repository } = makeRepository();
    await expect(repository.getCampusFeed('bad-cursor')).rejects.toMatchObject({ code: 'INVALID_CURSOR' });
    await expect(repository.getCampusFeed(null, 51)).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.getCampusFeed('x'.repeat(2049))).rejects.toBeInstanceOf(UgcFailure);
  });
});
