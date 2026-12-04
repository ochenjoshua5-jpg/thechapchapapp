import type { KeyValueStorage } from '@/src/auth/storage';
import type { Page } from '@/src/backend/types';
import {
  UgcFailure,
  invalidUgcCursorFailure,
  invalidUgcInputFailure,
  ugcUnavailableFailure,
} from '@/src/ugc/errors';
import type {
  CampusFeedItem,
  UgcActionResult,
  UgcAuthorSubmission,
  UgcPollOption,
  UgcReactionType,
  UgcRepository,
  UgcWriteResult,
  UgcReply,
  UgcReplyCursor,
  UgcReplyPage,
  UgcReplyResult,
} from '@/src/ugc/types';
import { createIdempotencyKey, isIdempotencyKey } from '@/src/ugc/idempotency';
import { getDemoBlockedUserIds } from '@/src/safety/demoRepository';
import { DEMO_POST_AUTHOR_BY_ID } from '@/src/safety/demoData';

export const DEMO_UGC_STORAGE_KEY = 'chapchap.ugc.demo.v1';
const MAX_FEED_PAGE_SIZE = 50;
const MAX_CURSOR_LENGTH = 2048;
const REACTION_TYPES: readonly UgcReactionType[] = ['support', 'helpful', 'celebrate'];
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type StoredPost = Omit<CampusFeedItem, 'moderationState'> & { moderationState: 'pending' | 'approved' };
type Operation = 'create-post' | 'create-poll' | 'reaction' | 'vote';
type StoredActionResult = UgcWriteResult | UgcActionResult;

type LedgerRecord = {
  key: string;
  operation: Operation;
  fingerprint: string;
  result: StoredActionResult;
};

type ReactionRecord = {
  id: string;
  postId: string;
  reactionType: UgcReactionType;
};

type VoteRecord = {
  id: string;
  postId: string;
  optionId: string;
};

type DemoState = {
  version: 1;
  posts: StoredPost[];
  reactions: ReactionRecord[];
  votes: VoteRecord[];
  ledger: LedgerRecord[];
  nextId: number;
};

type FeedCursor = { createdAt: string; id: string };

const SAMPLE_FEED: readonly CampusFeedItem[] = [
  {
    id: '00000000-0000-4000-8000-000000000201',
    kind: 'text',
    body: 'A few classmates are planning a quiet study session after lessons. What topic would help you most this week?',
    createdAt: '2026-11-29T09:15:00.000Z',
    moderationState: 'approved',
    options: [],
  },
  {
    id: '00000000-0000-4000-8000-000000000202',
    kind: 'poll',
    body: 'Which subject would you like to review together?',
    createdAt: '2026-11-29T08:30:00.000Z',
    moderationState: 'approved',
    options: [
      { id: '00000000-0000-4000-8000-000000000203', position: 1, text: 'Mathematics' },
      { id: '00000000-0000-4000-8000-000000000204', position: 2, text: 'Biology' },
      { id: '00000000-0000-4000-8000-000000000205', position: 3, text: 'Literature' },
    ],
  },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function characterCount(value: string): number {
  return Array.from(value).length;
}

function validatePlainText(value: unknown, maximum: number, allowLineBreaks = false): string {
  if (typeof value !== 'string') {
    throw invalidUgcInputFailure();
  }
  const trimmed = value.trim();
  const checked = allowLineBreaks ? trimmed.replace(/[\n\t]/g, '') : trimmed;
  if (
    characterCount(trimmed) < 1
    || characterCount(trimmed) > maximum
    || /[\u0000-\u001f\u007f]/.test(checked)
  ) {
    throw invalidUgcInputFailure();
  }
  return trimmed;
}

function validateIdempotencyKey(value: string): void {
  if (!isIdempotencyKey(value)) {
    throw invalidUgcInputFailure();
  }
}

function validatePageSize(pageSize: number): void {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_FEED_PAGE_SIZE) {
    throw invalidUgcInputFailure();
  }
}

function parseStoredPost(value: unknown): StoredPost | null {
  if (
    !isRecord(value)
    || typeof value.id !== 'string'
    || !UUID_PATTERN.test(value.id)
    || (value.kind !== 'text' && value.kind !== 'poll')
    || typeof value.body !== 'string'
    || characterCount(value.body) < 1
    || characterCount(value.body) > (value.kind === 'poll' ? 500 : 1000)
    || typeof value.createdAt !== 'string'
    || !Number.isFinite(Date.parse(value.createdAt))
    || (value.moderationState !== 'pending' && value.moderationState !== 'approved')
    || !Array.isArray(value.options)
  ) {
    return null;
  }

  const options: UgcPollOption[] = [];
  for (const option of value.options) {
    if (
      !isRecord(option)
      || typeof option.id !== 'string'
      || !UUID_PATTERN.test(option.id)
      || !Number.isInteger(option.position)
      || (option.position as number) < 1
      || (option.position as number) > 6
      || typeof option.text !== 'string'
      || characterCount(option.text) < 1
      || characterCount(option.text) > 80
    ) {
      return null;
    }
    options.push({ id: option.id, position: option.position as number, text: option.text });
  }

  if (
    value.kind === 'poll' && (options.length < 2 || options.length > 6)
    || value.kind === 'text' && options.length !== 0
    || options.some((option, index) => index > 0 && options[index - 1]!.position >= option.position)
  ) {
    return null;
  }

  return {
    id: value.id,
    kind: value.kind,
    body: value.body,
    createdAt: value.createdAt,
    moderationState: value.moderationState,
    options,
  };
}

function parseState(value: unknown): DemoState | null {
  if (
    !isRecord(value)
    || value.version !== 1
    || !Array.isArray(value.posts)
    || !Array.isArray(value.reactions)
    || !Array.isArray(value.votes)
    || !Array.isArray(value.ledger)
    || !Number.isInteger(value.nextId)
    || (value.nextId as number) < 300
  ) {
    return null;
  }

  const posts = value.posts.map(parseStoredPost);
  if (posts.some((post) => post === null)) return null;

  const reactions: ReactionRecord[] = [];
  for (const reaction of value.reactions) {
    if (
      !isRecord(reaction)
      || typeof reaction.id !== 'string'
      || !UUID_PATTERN.test(reaction.id)
      || typeof reaction.postId !== 'string'
      || !UUID_PATTERN.test(reaction.postId)
      || typeof reaction.reactionType !== 'string'
      || !REACTION_TYPES.includes(reaction.reactionType as UgcReactionType)
    ) return null;
    reactions.push({
      id: reaction.id,
      postId: reaction.postId,
      reactionType: reaction.reactionType as UgcReactionType,
    });
  }

  const votes: VoteRecord[] = [];
  for (const vote of value.votes) {
    if (
      !isRecord(vote)
      || typeof vote.id !== 'string'
      || !UUID_PATTERN.test(vote.id)
      || typeof vote.postId !== 'string'
      || !UUID_PATTERN.test(vote.postId)
      || typeof vote.optionId !== 'string'
      || !UUID_PATTERN.test(vote.optionId)
    ) return null;
    votes.push({ id: vote.id, postId: vote.postId, optionId: vote.optionId });
  }

  const operations: readonly Operation[] = ['create-post', 'create-poll', 'reaction', 'vote'];
  const ledger: LedgerRecord[] = [];
  for (const record of value.ledger) {
    if (
      !isRecord(record)
      || !isIdempotencyKey(record.key)
      || typeof record.operation !== 'string'
      || !operations.includes(record.operation as Operation)
      || typeof record.fingerprint !== 'string'
      || !isRecord(record.result)
    ) return null;
    ledger.push({
      key: record.key,
      operation: record.operation as Operation,
      fingerprint: record.fingerprint,
      result: record.result as unknown as StoredActionResult,
    });
  }

  return {
    version: 1,
    posts: posts as StoredPost[],
    reactions,
    votes,
    ledger,
    nextId: value.nextId as number,
  };
}

function initialState(): DemoState {
  return { version: 1, posts: [], reactions: [], votes: [], ledger: [], nextId: 300 };
}

function compareFeedItems(left: CampusFeedItem, right: CampusFeedItem): number {
  const timeDifference = Date.parse(right.createdAt) - Date.parse(left.createdAt);
  if (timeDifference !== 0) return timeDifference;
  return right.id.localeCompare(left.id);
}

function encodeCursor(item: CampusFeedItem): string {
  return `demo-ugc-v1:${encodeURIComponent(item.createdAt)}:${item.id}`;
}

function decodeCursor(cursor: string | null): FeedCursor | null {
  if (cursor === null) return null;
  if (cursor.length === 0 || cursor.length > MAX_CURSOR_LENGTH || !cursor.startsWith('demo-ugc-v1:')) {
    throw invalidUgcCursorFailure();
  }
  const separator = cursor.lastIndexOf(':');
  if (separator <= 'demo-ugc-v1:'.length) throw invalidUgcCursorFailure();

  try {
    const createdAt = decodeURIComponent(cursor.slice('demo-ugc-v1:'.length, separator));
    const id = cursor.slice(separator + 1);
    if (!Number.isFinite(Date.parse(createdAt)) || !UUID_PATTERN.test(id)) {
      throw invalidUgcCursorFailure();
    }
    return { createdAt, id };
  } catch (error) {
    if (error instanceof UgcFailure) throw error;
    throw invalidUgcCursorFailure();
  }
}

function fingerprint(...parts: string[]): string {
  return JSON.stringify(parts);
}

function nextUuid(sequence: number): string {
  return `00000000-0000-4000-8000-${sequence.toString(16).padStart(12, '0')}`;
}

/**
 * Local-only fixture repository. Sample content is explicitly synthetic and approved;
 * new user-created demo items are shown only in the local synthetic feed.
 * Previously pending items stay pending; no real moderation is implied.
 */
export class DemoUgcRepository implements UgcRepository {
  private state: DemoState | null = null;
  private loadPromise: Promise<void> | null = null;
  private operationQueue: Promise<void> = Promise.resolve();

  constructor(private readonly storage: KeyValueStorage) {}

  /** Clears both persisted UGC and this repository instance's in-memory account cache. */
  async clearLocalData(): Promise<void> {
    await this.runExclusive(async () => {
      try {
        await this.storage.removeItem(DEMO_UGC_STORAGE_KEY);
      } catch {
        throw ugcUnavailableFailure();
      }
      this.state = null;
      this.loadPromise = null;
    });
  }

  async getCampusFeed(cursor: string | null = null, pageSize = 20): Promise<Page<CampusFeedItem>> {
    validatePageSize(pageSize);
    const decodedCursor = decodeCursor(cursor);

    return this.runExclusive(async () => {
      await this.ensureLoaded();
      // Synthetic author links exist only to exercise the same block filtering as local Supabase.
      const blockedUserIds = new Set(await getDemoBlockedUserIds(this.storage));
      const created: CampusFeedItem[] = this.state!.posts
        .filter((post): post is StoredPost & { moderationState: 'approved' } => post.moderationState === 'approved')
        .map((post) => ({ ...post, options: post.options.map((option) => ({ ...option })) }));
      const candidates: CampusFeedItem[] = [...SAMPLE_FEED
        .filter((item) => {
          const authorId = DEMO_POST_AUTHOR_BY_ID[item.id];
          return !authorId || !blockedUserIds.has(authorId);
        })
        .map((item) => ({ ...item, options: item.options.map((option) => ({ ...option })) })), ...created]
        .sort(compareFeedItems);

      const remaining = decodedCursor
        ? candidates.filter((item) => Date.parse(item.createdAt) < Date.parse(decodedCursor.createdAt)
          || Date.parse(item.createdAt) === Date.parse(decodedCursor.createdAt) && item.id < decodedCursor.id)
        : candidates;
      const items = remaining.slice(0, pageSize);
      const lastItem = items[items.length - 1];
      return {
        items,
        nextCursor: remaining.length > pageSize && lastItem ? encodeCursor(lastItem) : null,
      };
    });
  }

  /** Demo replies live only in memory for this session and are never persisted or sent anywhere. */
  private readonly demoReplies = new Map<string, { reply: UgcReply; key: string }[]>();

  async listReplies(postId: string, cursor: UgcReplyCursor | null = null, limit = 20): Promise<UgcReplyPage> {
    if (!UUID_PATTERN.test(postId) || !Number.isInteger(limit) || limit < 1 || limit > 50) {
      throw invalidUgcInputFailure();
    }
    const ordered = [...(this.demoReplies.get(postId) ?? [])]
      .map((entry) => entry.reply)
      .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt) || right.id.localeCompare(left.id));
    const startIndex = cursor
      ? ordered.findIndex((reply) => reply.id === cursor.id) + 1
      : 0;
    const page = ordered.slice(startIndex, startIndex + limit);
    const hasMore = startIndex + limit < ordered.length;
    const last = page[page.length - 1];
    return {
      replies: page,
      hasMore,
      nextCursor: hasMore && last ? { createdAt: last.createdAt, id: last.id } : null,
    };
  }

  async createReply(input: { postId: string; body: string; idempotencyKey: string }): Promise<UgcReplyResult> {
    validateIdempotencyKey(input.idempotencyKey);
    if (!UUID_PATTERN.test(input.postId)) throw invalidUgcInputFailure();
    const body = input.body.trim();
    if (body.length < 1 || Array.from(body).length > 500 || /[\u0000-\u001f\u007f]/.test(body)) {
      throw invalidUgcInputFailure();
    }
    const entries = this.demoReplies.get(input.postId) ?? [];
    const existing = entries.find((entry) => entry.key === input.idempotencyKey);
    if (existing) {
      return { replyId: existing.reply.id, createdAt: existing.reply.createdAt, idempotent: true };
    }
    const reply: UgcReply = {
      id: createIdempotencyKey(),
      body,
      createdAt: new Date().toISOString(),
      authorLabel: 'Community member',
      isOwn: true,
    };
    entries.push({ reply, key: input.idempotencyKey });
    this.demoReplies.set(input.postId, entries);
    return { replyId: reply.id, createdAt: reply.createdAt, idempotent: false };
  }

  async deleteMyReply(replyId: string): Promise<void> {
    if (!UUID_PATTERN.test(replyId)) throw invalidUgcInputFailure();
    for (const [postId, entries] of this.demoReplies) {
      const remaining = entries.filter((entry) => entry.reply.id !== replyId);
      if (remaining.length !== entries.length) {
        this.demoReplies.set(postId, remaining);
        return;
      }
    }
    throw new UgcFailure('NOT_FOUND', 'The previous content request is no longer available.');
  }

  async uploadPostPhoto(_input: { localUri: string; mimeType: string }): Promise<string> {
    // Photos need a live account and the post-media bucket; demo mode never uploads.
    throw ugcUnavailableFailure();
  }

  async createPhotoPost(_input: { body: string; storagePath: string; idempotencyKey: string }): Promise<UgcWriteResult> {
    throw ugcUnavailableFailure();
  }

  async getPostMediaUrl(_postId: string): Promise<string | null> {
    return null;
  }

  async getMySubmissions(): Promise<UgcAuthorSubmission[]> {
    return this.runExclusive(async () => {
      await this.ensureLoaded();
      return [...this.state!.posts]
        .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt) || right.id.localeCompare(left.id))
        .slice(0, 20)
        .map((post) => ({
          id: post.id,
          kind: post.kind,
          body: post.body,
          createdAt: post.createdAt,
          moderationState: post.moderationState,
        }));
    });
  }

  async createPost(input: { body: string; idempotencyKey: string }): Promise<UgcWriteResult> {
    const body = validatePlainText(input.body, 1000, true);
    validateIdempotencyKey(input.idempotencyKey);
    const requestFingerprint = fingerprint('create-post', body);

    return this.runExclusive(async () => {
      await this.ensureLoaded();
      const replay = this.findReplay(input.idempotencyKey, 'create-post', requestFingerprint);
      if (replay) return { ...(replay as UgcWriteResult), idempotent: true };

      const postId = nextUuid(this.state!.nextId++);
      const createdAt = new Date().toISOString();
      const result: UgcWriteResult = { postId, moderationState: 'approved', createdAt, idempotent: false };
      this.state!.posts.push({
        id: postId,
        kind: 'text',
        body,
        createdAt,
        moderationState: 'approved',
        options: [],
      });
      this.state!.ledger.push({
        key: input.idempotencyKey,
        operation: 'create-post',
        fingerprint: requestFingerprint,
        result,
      });
      await this.persistBestEffort();
      return result;
    });
  }

  async createPoll(input: { prompt: string; options: string[]; idempotencyKey: string }): Promise<UgcWriteResult> {
    const prompt = validatePlainText(input.prompt, 500);
    validateIdempotencyKey(input.idempotencyKey);
    if (!Array.isArray(input.options) || input.options.length < 2 || input.options.length > 6) {
      throw invalidUgcInputFailure();
    }
    const options = input.options.map((option) => validatePlainText(option, 80));
    if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
      throw invalidUgcInputFailure();
    }
    const requestFingerprint = fingerprint('create-poll', prompt, ...options);

    return this.runExclusive(async () => {
      await this.ensureLoaded();
      const replay = this.findReplay(input.idempotencyKey, 'create-poll', requestFingerprint);
      if (replay) return { ...(replay as UgcWriteResult), idempotent: true };

      const postId = nextUuid(this.state!.nextId++);
      const createdAt = new Date().toISOString();
      const pollOptions = options.map((text, index) => ({
        id: nextUuid(this.state!.nextId++),
        position: index + 1,
        text,
      }));
      const result: UgcWriteResult = { postId, moderationState: 'approved', createdAt, idempotent: false };
      this.state!.posts.push({
        id: postId,
        kind: 'poll',
        body: prompt,
        createdAt,
        moderationState: 'approved',
        options: pollOptions,
      });
      this.state!.ledger.push({
        key: input.idempotencyKey,
        operation: 'create-poll',
        fingerprint: requestFingerprint,
        result,
      });
      await this.persistBestEffort();
      return result;
    });
  }

  async reactToPost(input: {
    postId: string;
    reactionType: UgcReactionType;
    idempotencyKey: string;
  }): Promise<UgcActionResult> {
    validateIdempotencyKey(input.idempotencyKey);
    if (!UUID_PATTERN.test(input.postId) || !REACTION_TYPES.includes(input.reactionType)) {
      throw invalidUgcInputFailure();
    }
    const requestFingerprint = fingerprint('reaction', input.postId, input.reactionType);

    return this.runExclusive(async () => {
      await this.ensureLoaded();
      const replay = this.findReplay(input.idempotencyKey, 'reaction', requestFingerprint);
      if (replay) return { ...(replay as UgcActionResult), idempotent: true };
      if (!this.findApprovedPost(input.postId)) {
        throw new UgcFailure('FORBIDDEN', 'This campus post is not available for that action.');
      }

      const existing = this.state!.reactions.find((reaction) => reaction.postId === input.postId);
      const reactionId = existing?.id ?? nextUuid(this.state!.nextId++);
      if (existing) {
        existing.reactionType = input.reactionType;
      } else {
        this.state!.reactions.push({ id: reactionId, postId: input.postId, reactionType: input.reactionType });
      }
      const result: UgcActionResult = { id: reactionId, idempotent: false };
      this.state!.ledger.push({
        key: input.idempotencyKey,
        operation: 'reaction',
        fingerprint: requestFingerprint,
        result,
      });
      await this.persistBestEffort();
      return result;
    });
  }

  async voteInPoll(input: { postId: string; optionId: string; idempotencyKey: string }): Promise<UgcActionResult> {
    validateIdempotencyKey(input.idempotencyKey);
    if (!UUID_PATTERN.test(input.postId) || !UUID_PATTERN.test(input.optionId)) {
      throw invalidUgcInputFailure();
    }
    const requestFingerprint = fingerprint('vote', input.postId, input.optionId);

    return this.runExclusive(async () => {
      await this.ensureLoaded();
      const replay = this.findReplay(input.idempotencyKey, 'vote', requestFingerprint);
      if (replay) return { ...(replay as UgcActionResult), idempotent: true };

      const poll = this.findApprovedPost(input.postId);
      if (!poll || poll.kind !== 'poll' || !poll.options.some((option) => option.id === input.optionId)) {
        throw new UgcFailure('FORBIDDEN', 'This poll or option is not available for that action.');
      }
      if (this.state!.votes.some((vote) => vote.postId === input.postId)) {
        throw new UgcFailure('CONFLICT', 'A vote has already been recorded for this poll.');
      }

      const voteId = nextUuid(this.state!.nextId++);
      const result: UgcActionResult = { id: voteId, idempotent: false };
      this.state!.votes.push({ id: voteId, postId: input.postId, optionId: input.optionId });
      this.state!.ledger.push({
        key: input.idempotencyKey,
        operation: 'vote',
        fingerprint: requestFingerprint,
        result,
      });
      await this.persistBestEffort();
      return result;
    });
  }

  private async ensureLoaded(): Promise<void> {
    if (this.state) return;
    if (!this.loadPromise) {
      this.loadPromise = (async () => {
        try {
          const raw = await this.storage.getItem(DEMO_UGC_STORAGE_KEY);
          const parsed = raw === null ? null : parseState(JSON.parse(raw) as unknown);
          this.state = parsed ?? initialState();
          if (raw !== null && parsed === null) {
            await this.storage.removeItem(DEMO_UGC_STORAGE_KEY).catch(() => undefined);
          }
        } catch {
          this.state = initialState();
        }
      })();
    }
    await this.loadPromise;
  }

  private async persistBestEffort(): Promise<void> {
    if (!this.state) return;
    try {
      await this.storage.setItem(DEMO_UGC_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Demo writes still work for this process if device storage is unavailable.
    }
  }

  private findReplay(key: string, operation: Operation, requestFingerprint: string): StoredActionResult | null {
    const existing = this.state!.ledger.find((record) => record.key === key);
    if (!existing) return null;
    if (existing.operation !== operation || existing.fingerprint !== requestFingerprint) {
      throw new UgcFailure('CONFLICT', 'That retry key was already used for a different request.');
    }
    return existing.result;
  }

  private findApprovedPost(postId: string): CampusFeedItem | null {
    const fixture = SAMPLE_FEED.find((item) => item.id === postId);
    if (fixture) return fixture;
    const post = this.state?.posts.find((item) => item.id === postId && item.moderationState === 'approved');
    return post ? { ...post, moderationState: 'approved' } : null;
  }

  private runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const result = this.operationQueue.then(operation);
    this.operationQueue = result.then(() => undefined, () => undefined);
    return result;
  }
}
