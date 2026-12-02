import type { FeedFailure } from '@/src/components/feed/types';
import { UgcFailure } from '@/src/ugc/errors';

export function describeFailure(error: unknown, scope: FeedFailure['scope'], fallback: string): FeedFailure {
  if (error instanceof UgcFailure) {
    return {
      message: error.message,
      retryable: error.retryable,
      offline: error.code === 'BACKEND_UNAVAILABLE',
      scope,
    };
  }
  return { message: fallback, retryable: true, offline: true, scope };
}
