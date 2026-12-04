import type { SupabaseClient } from '@supabase/supabase-js';

import { LocalSupabaseUgcRepository } from '@/src/ugc/localSupabaseRepository';
import { UgcFailure } from '@/src/ugc/errors';

const postId = '00000000-0000-4000-8000-000000000101';
const pollId = '00000000-0000-4000-8000-000000000102';
const optionId = '00000000-0000-4000-8000-000000000103';
const idempotencyKey = '00000000-0000-4000-8000-000000000104';
const timestamp = '2026-11-29T12:00:00.000Z';

function makeClient(data: unknown, error: unknown = null) {
  const rpc = jest.fn().mockResolvedValue({ data, error });
  return { client: { rpc } as unknown as SupabaseClient, rpc };
}

const feed = {
  items: [
    {
      id: postId,
      kind: 'text',
      body: 'A safe campus post.',
      createdAt: timestamp,
      moderationState: 'approved',
      options: [],
      authorUserId: 'private-author',
      campusSlug: 'bweyogerere',
      voteCount: 42,
    },
    {
      id: pollId,
      kind: 'poll',
      body: 'Which topic should we study?',
      createdAt: timestamp,
      moderationState: 'approved',
      options: [
        { id: optionId, position: 1, text: 'Science', voterIds: ['private-voter'] },
        { id: '00000000-0000-4000-8000-000000000105', position: 2, text: 'Reading' },
      ],
    },
  ],
  nextCursor: 'opaque_cursor_1',
};

describe('local Supabase UGC repository', () => {
  it('uses the authenticated campus-feed RPC and projects an allow-listed approved DTO', async () => {
    const { client, rpc } = makeClient(feed);
    const repository = new LocalSupabaseUgcRepository(client);

    const page = await repository.getCampusFeed('opaque_cursor_0', 12);

    expect(rpc).toHaveBeenCalledWith('get_campus_feed', {
      p_cursor: 'opaque_cursor_0',
      p_page_size: 12,
    });
    expect(page).toEqual({
      items: [
        {
          id: postId,
          kind: 'text',
          body: 'A safe campus post.',
          createdAt: timestamp,
          moderationState: 'approved',
          options: [],
          hasMedia: false,
        },
        {
          id: pollId,
          kind: 'poll',
          body: 'Which topic should we study?',
          createdAt: timestamp,
          moderationState: 'approved',
          options: [
            { id: optionId, position: 1, text: 'Science' },
            { id: '00000000-0000-4000-8000-000000000105', position: 2, text: 'Reading' },
          ],
          hasMedia: false,
        },
      ],
      nextCursor: 'opaque_cursor_1',
    });
    expect(JSON.stringify(page)).not.toContain('private-author');
    expect(JSON.stringify(page)).not.toContain('private-voter');
  });

  it('rejects non-approved feed items and malformed poll shapes rather than displaying them', async () => {
    const pending = makeClient({ ...feed, items: [{ ...feed.items[0], moderationState: 'pending' }] });
    await expect(new LocalSupabaseUgcRepository(pending.client).getCampusFeed()).rejects.toMatchObject({
      code: 'INVALID_DATA',
    });

    const malformedPoll = makeClient({
      ...feed,
      items: [{ ...feed.items[1], options: [{ id: optionId, position: 1, text: 'Only one' }] }],
    });
    await expect(new LocalSupabaseUgcRepository(malformedPoll.client).getCampusFeed()).rejects.toMatchObject({
      code: 'INVALID_DATA',
    });
  });

  it('reads only the signed-in author status fields through the owner-scoped RLS projection', async () => {
    const select = jest.fn();
    const order = jest.fn();
    const limit = jest.fn().mockResolvedValue({
      data: [{
        id: postId,
        post_kind: 'text',
        body: 'Private author text.',
        created_at: timestamp,
        moderation_state: 'rejected',
        author_user_id: 'private-author',
        campus_slug: 'private-campus',
      }],
      error: null,
    });
    const builder = {
      select: (...args: unknown[]) => { select(...args); return builder; },
      order: (...args: unknown[]) => { order(...args); return builder; },
      limit,
    };
    const from = jest.fn().mockReturnValue(builder);
    const client = { from } as unknown as SupabaseClient;
    const repository = new LocalSupabaseUgcRepository(client);

    await expect(repository.getMySubmissions()).resolves.toEqual([{
      id: postId,
      kind: 'text',
      body: 'Private author text.',
      createdAt: timestamp,
      moderationState: 'rejected',
    }]);
    expect(from).toHaveBeenCalledWith('community_posts');
    expect(select).toHaveBeenCalledWith('id, post_kind, body, created_at, moderation_state');
    expect(order).toHaveBeenNthCalledWith(1, 'created_at', { ascending: false });
    expect(order).toHaveBeenNthCalledWith(2, 'id', { ascending: false });
    expect(limit).toHaveBeenCalledWith(20);
  });

  it('creates text posts with server-aligned trimming and reads the pending state', async () => {
    const result = {
      postId,
      moderationState: 'pending',
      createdAt: timestamp,
      idempotent: false,
    };
    const { client, rpc } = makeClient(result);
    const repository = new LocalSupabaseUgcRepository(client);

    await expect(repository.createPost({ body: '  A short thought.  ', idempotencyKey })).resolves.toEqual(result);
    expect(rpc).toHaveBeenCalledWith('create_community_post', {
      p_body: 'A short thought.',
      p_idempotency_key: idempotencyKey,
    });
  });

  it('creates bounded polls through the RPC and preserves the retry result', async () => {
    const result = { postId: pollId, moderationState: 'pending', createdAt: timestamp, idempotent: true };
    const { client, rpc } = makeClient(result);
    const repository = new LocalSupabaseUgcRepository(client);

    await expect(repository.createPoll({
      prompt: '  Which topic? ',
      options: [' Science ', 'Reading'],
      idempotencyKey,
    })).resolves.toEqual(result);
    expect(rpc).toHaveBeenCalledWith('create_community_poll', {
      p_prompt: 'Which topic?',
      p_options: ['Science', 'Reading'],
      p_idempotency_key: idempotencyKey,
    });
  });

  it('sends reaction and vote requests with caller-stable idempotency keys', async () => {
    const reaction = makeClient({ reactionId: postId, idempotent: true });
    const repository = new LocalSupabaseUgcRepository(reaction.client);
    await expect(repository.reactToPost({ postId, reactionType: 'support', idempotencyKey })).resolves.toEqual({
      id: postId,
      idempotent: true,
    });
    expect(reaction.rpc).toHaveBeenCalledWith('react_to_community_post', {
      p_post_id: postId,
      p_reaction_type: 'support',
      p_idempotency_key: idempotencyKey,
    });

    const vote = makeClient({ voteId: optionId, idempotent: false });
    await expect(new LocalSupabaseUgcRepository(vote.client).voteInPoll({
      postId: pollId,
      optionId,
      idempotencyKey,
    })).resolves.toEqual({ id: optionId, idempotent: false });
    expect(vote.rpc).toHaveBeenCalledWith('vote_in_community_poll', {
      p_post_id: pollId,
      p_option_id: optionId,
      p_idempotency_key: idempotencyKey,
    });
  });

  it('validates content, poll options, UUIDs, cursor length, and page size before making a request', async () => {
    const { client, rpc } = makeClient(feed);
    const repository = new LocalSupabaseUgcRepository(client);

    await expect(repository.createPost({ body: ' ', idempotencyKey })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.createPost({ body: 'x'.repeat(1001), idempotencyKey })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.createPost({ body: 'valid', idempotencyKey: 'not-a-uuid' })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.createPoll({ prompt: 'Poll', options: ['Same', 'same'], idempotencyKey })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.createPoll({ prompt: 'Poll', options: ['Only one'], idempotencyKey })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.reactToPost({ postId: 'bad-id', reactionType: 'support', idempotencyKey })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.getCampusFeed(null, 51)).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.getCampusFeed('x'.repeat(2049), 20)).rejects.toMatchObject({ code: 'INVALID_CURSOR' });
    expect(rpc).not.toHaveBeenCalled();
  });

  it('maps auth, ownership, validation, and duplicate-request failures to safe app errors', async () => {
    const cases = [
      [{ code: '42501', message: 'Authentication required.' }, 'NOT_AUTHENTICATED'],
      [{ code: '42501', message: 'Post is not available for this action.' }, 'FORBIDDEN'],
      [{ code: '22023', message: 'Invalid feed cursor.' }, 'INVALID_CURSOR'],
      [{ code: '23505', message: 'private database detail' }, 'CONFLICT'],
    ] as const;

    for (const [error, code] of cases) {
      const { client } = makeClient(null, error);
      await expect(new LocalSupabaseUgcRepository(client).getCampusFeed()).rejects.toMatchObject({
        code,
        retryable: false,
      });
    }
  });

  it('hides raw provider errors and marks only generic backend failures retryable', async () => {
    const { client } = makeClient(null, { code: 'XX000', message: 'private database detail' });
    const repository = new LocalSupabaseUgcRepository(client);

    try {
      await repository.getCampusFeed();
      throw new Error('expected the feed request to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(UgcFailure);
      expect(error).toMatchObject({ code: 'BACKEND_UNAVAILABLE', retryable: true });
      expect((error as Error).message).not.toContain('private database detail');
    }
  });

  it('lists replies with a keyset cursor and never exposes author identifiers', async () => {
    const replyId = '00000000-0000-4000-8000-000000000201';
    const { client, rpc } = makeClient({
      replies: [{ id: replyId, body: 'Good luck!', createdAt: timestamp, authorLabel: 'Community member', isOwn: false, authorUserId: 'private-author' }],
      hasMore: true,
      nextCursor: { createdAt: timestamp, id: replyId },
    });
    const repository = new LocalSupabaseUgcRepository(client);

    const page = await repository.listReplies(postId, null, 20);

    expect(rpc).toHaveBeenCalledWith('list_post_replies', {
      p_post_id: postId,
      p_before_created_at: null,
      p_before_id: null,
      p_limit: 20,
    });
    expect(page.replies).toEqual([{ id: replyId, body: 'Good luck!', createdAt: timestamp, authorLabel: 'Community member', isOwn: false }]);
    expect(page.nextCursor).toEqual({ createdAt: timestamp, id: replyId });
    expect(JSON.stringify(page)).not.toContain('private-author');
  });

  it('fails closed on malformed reply pages and invalid reply input before any request', async () => {
    const malformed = makeClient({ replies: [], hasMore: 'yes' });
    await expect(new LocalSupabaseUgcRepository(malformed.client).listReplies(postId)).rejects.toMatchObject({ code: 'INVALID_DATA' });

    const unused = makeClient({});
    const repository = new LocalSupabaseUgcRepository(unused.client);
    await expect(repository.createReply({ postId, body: '   ', idempotencyKey })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.createReply({ postId, body: 'x'.repeat(501), idempotencyKey })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.createReply({ postId, body: 'bad\u0001text', idempotencyKey })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(repository.listReplies('not-a-uuid')).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    expect(unused.rpc).not.toHaveBeenCalled();
  });

  it('sends a reply with its idempotency key and maps a reused key to a conflict', async () => {
    const ok = makeClient({ replyId: postId, createdAt: timestamp, idempotent: false });
    await expect(new LocalSupabaseUgcRepository(ok.client).createReply({ postId, body: ' Thanks ', idempotencyKey }))
      .resolves.toEqual({ replyId: postId, createdAt: timestamp, idempotent: false });
    expect(ok.rpc).toHaveBeenCalledWith('create_post_reply', { p_post_id: postId, p_body: 'Thanks', p_idempotency_key: idempotencyKey });

    const reused = makeClient(null, { code: '23505', message: 'Idempotency key was already used for a different request.' });
    await expect(new LocalSupabaseUgcRepository(reused.client).createReply({ postId, body: 'Thanks', idempotencyKey }))
      .rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('deletes only through the owner RPC and reports ownership failures as not found', async () => {
    const replyId = '00000000-0000-4000-8000-000000000202';
    const ok = makeClient(null);
    await new LocalSupabaseUgcRepository(ok.client).deleteMyReply(replyId);
    expect(ok.rpc).toHaveBeenCalledWith('delete_my_post_reply', { p_reply_id: replyId });

    const denied = makeClient(null, { code: 'P0002', message: 'Reply is not available.' });
    await expect(new LocalSupabaseUgcRepository(denied.client).deleteMyReply(replyId)).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('creates photo posts only for owner-scoped storage paths and never sends a client-chosen campus', async () => {
    const path = `${'00000000-0000-4000-8000-000000000301'}/${'00000000-0000-4000-8000-000000000302'}.jpg`;
    const { client, rpc } = makeClient({ postId, moderationState: 'pending', createdAt: timestamp, idempotent: false });
    const repository = new LocalSupabaseUgcRepository(client);

    await repository.createPhotoPost({ body: 'Library view', storagePath: path, idempotencyKey });
    expect(rpc).toHaveBeenCalledWith('create_community_photo_post', {
      p_body: 'Library view',
      p_storage_path: path,
      p_idempotency_key: idempotencyKey,
    });

    await expect(repository.createPhotoPost({ body: 'Library view', storagePath: 'someone-else/photo.jpg', idempotencyKey }))
      .rejects.toMatchObject({ code: 'INVALID_INPUT' });
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('refuses to upload disallowed MIME types and returns a display URL only for a visible photo', async () => {
    const { client } = makeClient(null);
    const repository = new LocalSupabaseUgcRepository(client);
    await expect(repository.uploadPostPhoto({ localUri: 'file:///photo.gif', mimeType: 'image/gif' }))
      .rejects.toMatchObject({ code: 'INVALID_INPUT' });

    const visible = makeClient('00000000-0000-4000-8000-000000000301/00000000-0000-4000-8000-000000000302.jpg');
    const signed = jest.fn().mockResolvedValue({ data: { signedUrl: 'https://storage.example/signed' }, error: null });
    (visible.client as unknown as { storage: unknown }).storage = { from: jest.fn(() => ({ createSignedUrl: signed })) };
    await expect(new LocalSupabaseUgcRepository(visible.client).getPostMediaUrl(postId)).resolves.toBe('https://storage.example/signed');
    expect(signed).toHaveBeenCalledWith('00000000-0000-4000-8000-000000000301/00000000-0000-4000-8000-000000000302.jpg', 300);

    const hidden = makeClient(null);
    await expect(new LocalSupabaseUgcRepository(hidden.client).getPostMediaUrl(postId)).resolves.toBeNull();
  });

});
