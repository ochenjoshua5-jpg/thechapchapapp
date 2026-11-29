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
};
