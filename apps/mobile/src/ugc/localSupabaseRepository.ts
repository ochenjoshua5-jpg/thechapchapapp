import type { SupabaseClient } from '@supabase/supabase-js';

import { UgcFailure, invalidUgcCursorFailure, invalidUgcInputFailure, ugcUnavailableFailure } from '@/src/ugc/errors';
import type {
  CampusFeedItem,
  UgcActionResult,
  UgcAuthorSubmission,
  UgcModerationState,
  UgcPollOption,
  UgcRepository,
  UgcWriteResult,
} from '@/src/ugc/types';
import type { Page } from '@/src/backend/types';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MODERATION_STATES: readonly UgcModerationState[] = ['pending', 'approved', 'rejected', 'removed'];
const REACTION_TYPES = ['support', 'helpful', 'celebrate'] as const;
const MAX_FEED_PAGE_SIZE = 50;
const MAX_CURSOR_LENGTH = 2048;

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

function requireUuid(value: unknown): string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) {
    throw new UgcFailure('INVALID_DATA', 'The campus content service returned an unexpected identifier.');
  }
  return value;
}

function requireTimestamp(value: unknown): string {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
    throw new UgcFailure('INVALID_DATA', 'The campus content service returned an unexpected timestamp.');
  }
  return value;
}

function toPollOption(value: unknown): UgcPollOption {
  if (!isRecord(value) || !Number.isInteger(value.position) || (value.position as number) < 1 || (value.position as number) > 6) {
    throw new UgcFailure('INVALID_DATA', 'The campus content service returned an unexpected poll option.');
  }
  const text = value.text;
  if (typeof text !== 'string' || characterCount(text) < 1 || characterCount(text) > 80) {
    throw new UgcFailure('INVALID_DATA', 'The campus content service returned an unexpected poll option.');
  }
  return {
    id: requireUuid(value.id),
    position: value.position as number,
    text,
  };
}

function toFeedItem(value: unknown): CampusFeedItem {
  if (!isRecord(value) || (value.kind !== 'text' && value.kind !== 'poll')) {
    throw new UgcFailure('INVALID_DATA', 'The campus feed returned an unexpected item. Refresh and try again.');
  }
  if (value.moderationState !== 'approved' || typeof value.body !== 'string' || characterCount(value.body) < 1 || characterCount(value.body) > 1000) {
    throw new UgcFailure('INVALID_DATA', 'The campus feed returned content that does not match its approved-only contract.');
  }
  if (!Array.isArray(value.options)) {
    throw new UgcFailure('INVALID_DATA', 'The campus feed returned unexpected poll data. Refresh and try again.');
  }
  const options = value.options.map(toPollOption);
  if (
    value.kind === 'poll' && (options.length < 2 || options.length > 6)
    || value.kind === 'text' && options.length !== 0
  ) {
    throw new UgcFailure('INVALID_DATA', 'The campus feed returned unexpected poll data. Refresh and try again.');
  }
  if (options.some((option, index) => index > 0 && options[index - 1]!.position >= option.position)) {
    throw new UgcFailure('INVALID_DATA', 'The campus feed returned poll options in an unexpected order.');
  }
  return {
    id: requireUuid(value.id),
    kind: value.kind,
    body: value.body,
    createdAt: requireTimestamp(value.createdAt),
    moderationState: 'approved',
    options,
  };
}

function toPage(value: unknown): Page<CampusFeedItem> {
  if (!isRecord(value) || !Array.isArray(value.items)) {
    throw new UgcFailure('INVALID_DATA', 'The campus feed returned an unexpected page. Refresh and try again.');
  }
  const nextCursor = value.nextCursor;
  if (nextCursor !== null && (typeof nextCursor !== 'string' || nextCursor.length > MAX_CURSOR_LENGTH)) {
    throw new UgcFailure('INVALID_DATA', 'The campus feed returned an unexpected page cursor. Refresh and try again.');
  }
  return { items: value.items.map(toFeedItem), nextCursor };
}

function toAuthorSubmission(value: unknown): UgcAuthorSubmission {
  if (
    !isRecord(value)
    || (value.post_kind !== 'text' && value.post_kind !== 'poll')
    || typeof value.body !== 'string'
    || characterCount(value.body) < 1
    || characterCount(value.body) > (value.post_kind === 'poll' ? 500 : 1000)
    || typeof value.moderation_state !== 'string'
    || !MODERATION_STATES.includes(value.moderation_state as UgcModerationState)
  ) {
    throw new UgcFailure('INVALID_DATA', 'Your private submission list returned unexpected content.');
  }
  return {
    id: requireUuid(value.id),
    kind: value.post_kind,
    body: value.body,
    createdAt: requireTimestamp(value.created_at),
    moderationState: value.moderation_state as UgcModerationState,
  };
}

function toAuthorSubmissions(value: unknown): UgcAuthorSubmission[] {
  if (!Array.isArray(value)) {
    throw new UgcFailure('INVALID_DATA', 'Your private submission list was not in the expected format.');
  }
  return value.map(toAuthorSubmission);
}

function toWriteResult(value: unknown): UgcWriteResult {
  if (
    !isRecord(value)
    || typeof value.moderationState !== 'string'
    || !MODERATION_STATES.includes(value.moderationState as UgcModerationState)
    || typeof value.idempotent !== 'boolean'
  ) {
    throw new UgcFailure('INVALID_DATA', 'The content service returned an unexpected submission result.');
  }
  return {
    postId: requireUuid(value.postId),
    moderationState: value.moderationState as UgcModerationState,
    createdAt: requireTimestamp(value.createdAt),
    idempotent: value.idempotent,
  };
}

function toActionResult(value: unknown, key: 'reactionId' | 'voteId'): UgcActionResult {
  if (!isRecord(value) || typeof value.idempotent !== 'boolean') {
    throw new UgcFailure('INVALID_DATA', 'The content service returned an unexpected action result.');
  }
  return { id: requireUuid(value[key]), idempotent: value.idempotent };
}

function mapUgcError(error: unknown): UgcFailure {
  if (isRecord(error) && typeof error.code === 'string') {
    const message = typeof error.message === 'string' ? error.message.toLowerCase() : '';
    if (error.code === '42501') {
      return message.includes('authentication required')
        ? new UgcFailure('NOT_AUTHENTICATED', 'Sign in to use the campus feed.')
        : new UgcFailure('FORBIDDEN', 'This campus content or action is not available to your account.');
    }
    if (error.code === '22023') {
      return message.includes('cursor')
        ? invalidUgcCursorFailure()
        : invalidUgcInputFailure();
    }
    if (error.code === '23505') {
      return new UgcFailure('CONFLICT', 'That action was already completed or its retry key was reused.');
    }
    if (error.code === 'P0002') {
      return new UgcFailure('NOT_FOUND', 'The previous content request is no longer available.');
    }
  }
  return ugcUnavailableFailure();
}

function validateUuidInput(value: string): void {
  if (!UUID_PATTERN.test(value)) {
    throw invalidUgcInputFailure();
  }
}

function validateIdempotencyKey(value: string): void {
  validateUuidInput(value);
}

function validatePageSize(pageSize: number): void {
  if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > MAX_FEED_PAGE_SIZE) {
    throw invalidUgcInputFailure();
  }
}

/** Authenticated UGC adapter. All writes/read paging go through narrowly granted Postgres RPCs. */
export class LocalSupabaseUgcRepository implements UgcRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getCampusFeed(cursor: string | null = null, pageSize = 20): Promise<Page<CampusFeedItem>> {
    validatePageSize(pageSize);
    if (cursor !== null && (cursor.trim().length === 0 || cursor.length > MAX_CURSOR_LENGTH)) {
      throw invalidUgcCursorFailure();
    }
    const { data, error } = await this.client.rpc('get_campus_feed', {
      p_cursor: cursor,
      p_page_size: pageSize,
    });
    if (error) {
      throw mapUgcError(error);
    }
    return toPage(data as unknown);
  }

  async getMySubmissions(): Promise<UgcAuthorSubmission[]> {
    // RLS limits this table projection to auth.uid()'s own rows; never request author IDs or campus fields.
    const { data, error } = await this.client
      .from('community_posts')
      .select('id, post_kind, body, created_at, moderation_state')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .limit(20);
    if (error) {
      throw mapUgcError(error);
    }
    return toAuthorSubmissions(data as unknown);
  }

  async createPost(input: { body: string; idempotencyKey: string }): Promise<UgcWriteResult> {
    const body = validatePlainText(input.body, 1000, true);
    validateIdempotencyKey(input.idempotencyKey);
    const { data, error } = await this.client.rpc('create_community_post', {
      p_body: body,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) {
      throw mapUgcError(error);
    }
    return toWriteResult(data as unknown);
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
    const { data, error } = await this.client.rpc('create_community_poll', {
      p_prompt: prompt,
      p_options: options,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) {
      throw mapUgcError(error);
    }
    return toWriteResult(data as unknown);
  }

  async reactToPost(input: {
    postId: string;
    reactionType: (typeof REACTION_TYPES)[number];
    idempotencyKey: string;
  }): Promise<UgcActionResult> {
    validateUuidInput(input.postId);
    validateIdempotencyKey(input.idempotencyKey);
    if (!REACTION_TYPES.includes(input.reactionType)) {
      throw invalidUgcInputFailure();
    }
    const { data, error } = await this.client.rpc('react_to_community_post', {
      p_post_id: input.postId,
      p_reaction_type: input.reactionType,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) {
      throw mapUgcError(error);
    }
    return toActionResult(data as unknown, 'reactionId');
  }

  async voteInPoll(input: { postId: string; optionId: string; idempotencyKey: string }): Promise<UgcActionResult> {
    validateUuidInput(input.postId);
    validateUuidInput(input.optionId);
    validateIdempotencyKey(input.idempotencyKey);
    const { data, error } = await this.client.rpc('vote_in_community_poll', {
      p_post_id: input.postId,
      p_option_id: input.optionId,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) {
      throw mapUgcError(error);
    }
    return toActionResult(data as unknown, 'voteId');
  }
}
