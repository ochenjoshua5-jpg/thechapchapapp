import type { InterestSlug } from '@/src/backend/types';
import { isIdempotencyKey } from '@/src/ugc/idempotency';

const VALID_INTERESTS: readonly InterestSlug[] = [
  'reading', 'music', 'football', 'art', 'coding', 'environment', 'study-skills', 'board-games',
];

export type PostComposerKind = 'text' | 'poll';

export type PostComposerDraft = {
  kind: PostComposerKind | null;
  body: string;
  options: string[];
  interestSlugs: InterestSlug[];
  idempotencyKey: string | null;
};

export type FeedFailure = {
  message: string;
  retryable: boolean;
  offline: boolean;
  scope: 'feed' | 'page';
};

export type ReactionViewState = {
  idempotencyKey: string;
  status: 'sending' | 'failed' | 'saved';
  message?: string;
};

export type VoteViewState = {
  optionId: string;
  idempotencyKey: string;
  status: 'sending' | 'failed' | 'saved' | 'locked';
  message?: string;
};

export function createEmptyPostComposerDraft(): PostComposerDraft {
  return {
    kind: null,
    body: '',
    options: ['', ''],
    interestSlugs: [],
    idempotencyKey: null,
  };
}

export function parsePostComposerDraft(value: unknown): PostComposerDraft | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  if (
    record.kind !== null && record.kind !== 'text' && record.kind !== 'poll'
    || typeof record.body !== 'string'
    || !Array.isArray(record.options)
    || record.options.length < 2
    || record.options.length > 6
    || record.options.some((option) => typeof option !== 'string')
    || !Array.isArray(record.interestSlugs)
    || record.interestSlugs.some((interest) => typeof interest !== 'string' || !VALID_INTERESTS.includes(interest as InterestSlug))
    || record.idempotencyKey !== null && !isIdempotencyKey(record.idempotencyKey)
  ) return null;

  return {
    kind: record.kind,
    body: record.body.slice(0, record.kind === 'poll' ? 500 : 1000),
    options: record.options.map((option) => (option as string).slice(0, 80)),
    interestSlugs: record.interestSlugs.slice(0, 3) as InterestSlug[],
    idempotencyKey: record.idempotencyKey as string | null,
  };
}

export function validatePostComposerDraft(draft: PostComposerDraft): string | null {
  if (draft.kind === null) return 'Choose a post type to continue.';
  const trimmedBody = draft.body.trim();
  if (trimmedBody.length === 0) {
    return draft.kind === 'poll' ? 'Add a question for your poll.' : 'Write something before submitting.';
  }
  if (draft.kind === 'text' && Array.from(trimmedBody).length > 1000) {
    return 'Text posts can be up to 1,000 characters.';
  }
  if (draft.kind === 'poll' && Array.from(trimmedBody).length > 500) {
    return 'Poll questions can be up to 500 characters.';
  }
  if (draft.kind === 'poll') {
    const options = draft.options.map((option) => option.trim());
    if (options.length < 2 || options.length > 6) {
      return 'A poll needs between two and six options.';
    }
    if (options.some((option) => option.length === 0)) {
      return 'Add text to each poll option.';
    }
    if (options.some((option) => Array.from(option).length > 80)) {
      return 'Poll options can be up to 80 characters each.';
    }
    if (new Set(options.map((option) => option.toLocaleLowerCase())).size !== options.length) {
      return 'Poll options must be different from one another.';
    }
  }
  return null;
}
