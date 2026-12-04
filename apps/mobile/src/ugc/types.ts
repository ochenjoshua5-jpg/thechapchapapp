import type { Page } from '@/src/backend/types';

export type UgcPostKind = 'text' | 'poll';
export type UgcModerationState = 'pending' | 'approved' | 'rejected' | 'removed';
export type UgcReactionType = 'support' | 'helpful' | 'celebrate';

export type UgcPollOption = {
  id: string;
  position: number;
  text: string;
};

/** Safe feed projection. It contains no profile identity, campus, vote totals, or reaction totals. */
export type CampusFeedItem = {
  id: string;
  kind: UgcPostKind;
  body: string;
  createdAt: string;
  moderationState: 'approved';
  options: UgcPollOption[];
  /** True when the post has a photo. The storage path is never included; fetch it with getPostMediaUrl. */
  hasMedia?: boolean;
};

export type UgcReply = {
  id: string;
  body: string;
  createdAt: string;
  /** Always a neutral label such as "Community member". Replies never carry a display name or campus. */
  authorLabel: string;
  isOwn: boolean;
};

export type UgcReplyCursor = { createdAt: string; id: string };

export type UgcReplyPage = {
  replies: UgcReply[];
  hasMore: boolean;
  nextCursor: UgcReplyCursor | null;
};

export type UgcReplyResult = {
  replyId: string;
  createdAt: string;
  idempotent: boolean;
};

export type UgcWriteResult = {
  postId: string;
  moderationState: UgcModerationState;
  createdAt: string;
  idempotent: boolean;
};

/** Owner-only status projection; never included in the public campus feed. */
export type UgcAuthorSubmission = {
  id: string;
  kind: UgcPostKind;
  body: string;
  createdAt: string;
  moderationState: UgcModerationState;
};

export type UgcActionResult = {
  id: string;
  idempotent: boolean;
};

export type UgcRepository = {
  getCampusFeed(cursor?: string | null, pageSize?: number): Promise<Page<CampusFeedItem>>;
  /** Returns only the signed-in author's own submissions under owner-scoped access control. */
  getMySubmissions(): Promise<UgcAuthorSubmission[]>;
  createPost(input: { body: string; idempotencyKey: string }): Promise<UgcWriteResult>;
  createPoll(input: { prompt: string; options: string[]; idempotencyKey: string }): Promise<UgcWriteResult>;
  reactToPost(input: {
    postId: string;
    reactionType: UgcReactionType;
    idempotencyKey: string;
  }): Promise<UgcActionResult>;
  voteInPoll(input: {
    postId: string;
    optionId: string;
    idempotencyKey: string;
  }): Promise<UgcActionResult>;
  listReplies(postId: string, cursor?: UgcReplyCursor | null, limit?: number): Promise<UgcReplyPage>;
  createReply(input: { postId: string; body: string; idempotencyKey: string }): Promise<UgcReplyResult>;
  deleteMyReply(replyId: string): Promise<void>;
  /** Uploads one JPEG, PNG, or WebP to the owner-scoped `post-media` folder and returns its storage path. */
  uploadPostPhoto(input: { localUri: string; mimeType: string }): Promise<string>;
  createPhotoPost(input: { body: string; storagePath: string; idempotencyKey: string }): Promise<UgcWriteResult>;
  /** Returns a short-lived display URL for a visible photo, or null when the post has no photo. */
  getPostMediaUrl(postId: string): Promise<string | null>;
};

export const POST_PHOTO_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const POST_PHOTO_MAX_BYTES = 5 * 1024 * 1024;
