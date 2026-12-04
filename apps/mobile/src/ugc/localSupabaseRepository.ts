import type { SupabaseClient } from '@supabase/supabase-js';

import { UgcFailure, invalidUgcCursorFailure, invalidUgcInputFailure, ugcUnavailableFailure } from '@/src/ugc/errors';
import { createIdempotencyKey } from '@/src/ugc/idempotency';
import {
  POST_PHOTO_MAX_BYTES,
  POST_PHOTO_MIME_TYPES,
  type CampusFeedItem,
  type UgcActionResult,
  type UgcAuthorSubmission,
  type UgcModerationState,
  type UgcPollOption,
  type UgcReply,
  type UgcReplyCursor,
  type UgcReplyPage,
  type UgcReplyResult,
  type UgcRepository,
  type UgcWriteResult,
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
    hasMedia: value.hasMedia === true,
  };
}

const REPLY_BODY_MAX = 500;
const REPLY_PAGE_MAX = 50;
const MEDIA_URL_TTL_SECONDS = 300;

function toReply(value: unknown): UgcReply {
  if (
    !isRecord(value)
    || typeof value.body !== 'string'
    || characterCount(value.body) < 1
    || characterCount(value.body) > REPLY_BODY_MAX
    || typeof value.authorLabel !== 'string'
    || typeof value.isOwn !== 'boolean'
  ) {
    throw new UgcFailure('INVALID_DATA', 'The reply list returned unexpected content. Refresh and try again.');
  }
  return {
    id: requireUuid(value.id),
    body: value.body,
    createdAt: requireTimestamp(value.createdAt),
    authorLabel: value.authorLabel,
    isOwn: value.isOwn,
  };
}

function toReplyPage(value: unknown): UgcReplyPage {
  if (!isRecord(value) || !Array.isArray(value.replies) || typeof value.hasMore !== 'boolean') {
    throw new UgcFailure('INVALID_DATA', 'The reply list was not in the expected format. Refresh and try again.');
  }
  let nextCursor: UgcReplyCursor | null = null;
  if (value.hasMore) {
    if (!isRecord(value.nextCursor)) {
      throw new UgcFailure('INVALID_DATA', 'The reply list returned an unexpected page cursor. Refresh and try again.');
    }
    nextCursor = { createdAt: requireTimestamp(value.nextCursor.createdAt), id: requireUuid(value.nextCursor.id) };
  }
  return { replies: value.replies.map(toReply), hasMore: value.hasMore, nextCursor };
}

function toReplyResult(value: unknown): UgcReplyResult {
  if (!isRecord(value) || typeof value.idempotent !== 'boolean') {
    throw new UgcFailure('INVALID_DATA', 'The content service returned an unexpected reply result.');
  }
  return {
    replyId: requireUuid(value.replyId),
    createdAt: requireTimestamp(value.createdAt),
    idempotent: value.idempotent,
  };
}

function photoExtension(mimeType: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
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

  async listReplies(postId: string, cursor: UgcReplyCursor | null = null, limit = 20): Promise<UgcReplyPage> {
    validateUuidInput(postId);
    if (!Number.isInteger(limit) || limit < 1 || limit > REPLY_PAGE_MAX) {
      throw invalidUgcInputFailure();
    }
    if (cursor !== null) {
      validateUuidInput(cursor.id);
      if (!Number.isFinite(Date.parse(cursor.createdAt))) {
        throw invalidUgcCursorFailure();
      }
    }
    const { data, error } = await this.client.rpc('list_post_replies', {
      p_post_id: postId,
      p_before_created_at: cursor?.createdAt ?? null,
      p_before_id: cursor?.id ?? null,
      p_limit: limit,
    });
    if (error) {
      throw mapUgcError(error);
    }
    return toReplyPage(data as unknown);
  }

  async createReply(input: { postId: string; body: string; idempotencyKey: string }): Promise<UgcReplyResult> {
    validateUuidInput(input.postId);
    const body = validatePlainText(input.body, REPLY_BODY_MAX);
    validateIdempotencyKey(input.idempotencyKey);
    const { data, error } = await this.client.rpc('create_post_reply', {
      p_post_id: input.postId,
      p_body: body,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) {
      throw mapUgcError(error);
    }
    return toReplyResult(data as unknown);
  }

  async deleteMyReply(replyId: string): Promise<void> {
    validateUuidInput(replyId);
    const { error } = await this.client.rpc('delete_my_post_reply', { p_reply_id: replyId });
    if (error) {
      throw mapUgcError(error);
    }
  }

  async uploadPostPhoto(input: { localUri: string; mimeType: string }): Promise<string> {
    if (!(POST_PHOTO_MIME_TYPES as readonly string[]).includes(input.mimeType) || input.localUri.trim().length === 0) {
      throw invalidUgcInputFailure();
    }
    const { data: sessionData, error: sessionError } = await this.client.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (sessionError || !userId || !UUID_PATTERN.test(userId)) {
      throw new UgcFailure('NOT_AUTHENTICATED', 'Sign in to add a photo.');
    }
    let blob: Blob;
    try {
      blob = await (await fetch(input.localUri)).blob();
    } catch {
      throw new UgcFailure('INVALID_INPUT', 'That photo could not be read. Choose another photo.');
    }
    if (blob.size < 1 || blob.size > POST_PHOTO_MAX_BYTES) {
      throw new UgcFailure('INVALID_INPUT', 'Photos must be 5 MB or smaller.');
    }
    // The object name is server-checked: the first folder must equal auth.uid().
    const storagePath = `${userId}/${createIdempotencyKey()}.${photoExtension(input.mimeType)}`;
    const { error } = await this.client.storage.from('post-media').upload(storagePath, blob, {
      contentType: input.mimeType,
      upsert: false,
    });
    if (error) {
      throw new UgcFailure('BACKEND_UNAVAILABLE', 'The photo could not be uploaded. Try again.', true);
    }
    return storagePath;
  }

  async createPhotoPost(input: { body: string; storagePath: string; idempotencyKey: string }): Promise<UgcWriteResult> {
    const body = validatePlainText(input.body, 1000, true);
    validateIdempotencyKey(input.idempotencyKey);
    if (!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(input.storagePath)) {
      throw invalidUgcInputFailure();
    }
    const { data, error } = await this.client.rpc('create_community_photo_post', {
      p_body: body,
      p_storage_path: input.storagePath,
      p_idempotency_key: input.idempotencyKey,
    });
    if (error) {
      throw mapUgcError(error);
    }
    return toWriteResult(data as unknown);
  }

  async getPostMediaUrl(postId: string): Promise<string | null> {
    validateUuidInput(postId);
    const { data, error } = await this.client.rpc('get_post_media_path', { p_post_id: postId });
    if (error) {
      throw mapUgcError(error);
    }
    if (data === null) {
      return null;
    }
    if (typeof data !== 'string' || data.length === 0) {
      throw new UgcFailure('INVALID_DATA', 'The photo service returned an unexpected path.');
    }
    const { data: signed, error: signError } = await this.client.storage
      .from('post-media')
      .createSignedUrl(data, MEDIA_URL_TTL_SECONDS);
    if (signError || !signed?.signedUrl) {
      throw new UgcFailure('BACKEND_UNAVAILABLE', 'This photo could not be loaded. Try again.', true);
    }
    return signed.signedUrl;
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
