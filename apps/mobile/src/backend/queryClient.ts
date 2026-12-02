import { QueryClient } from '@tanstack/react-query';
import { UgcFailure } from '@/src/ugc/errors';

/** Retry only explicitly transient/network failures; never retry authorization or writes automatically. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      retry: (count, error) => count < 2 && (error instanceof TypeError || (error instanceof UgcFailure && error.retryable && error.code === 'BACKEND_UNAVAILABLE')),
    },
    mutations: { retry: false },
  },
});
