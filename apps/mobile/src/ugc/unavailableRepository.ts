import { ugcUnavailableFailure } from '@/src/ugc/errors';
import type { Page } from '@/src/backend/types';
import type {
  CampusFeedItem,
  UgcActionResult,
  UgcAuthorSubmission,
  UgcReactionType,
  UgcRepository,
  UgcWriteResult,
} from '@/src/ugc/types';

/** Keeps screens behind the typed UGC boundary when no backend or demo fixture is enabled. */
export class UnavailableUgcRepository implements UgcRepository {
  async getCampusFeed(_cursor?: string | null, _pageSize?: number): Promise<Page<CampusFeedItem>> {
    throw ugcUnavailableFailure();
  }

  async getMySubmissions(): Promise<UgcAuthorSubmission[]> {
    throw ugcUnavailableFailure();
  }

  async createPost(_input: { body: string; idempotencyKey: string }): Promise<UgcWriteResult> {
    throw ugcUnavailableFailure();
  }

  async createPoll(_input: { prompt: string; options: string[]; idempotencyKey: string }): Promise<UgcWriteResult> {
    throw ugcUnavailableFailure();
  }

  async reactToPost(_input: {
    postId: string;
    reactionType: UgcReactionType;
    idempotencyKey: string;
  }): Promise<UgcActionResult> {
    throw ugcUnavailableFailure();
  }

  async voteInPoll(_input: {
    postId: string;
    optionId: string;
    idempotencyKey: string;
  }): Promise<UgcActionResult> {
    throw ugcUnavailableFailure();
  }
}
