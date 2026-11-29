import { createRuntimeRepositories, authRepository, backendRepository } from '@/src/backend/runtime';
import type { AuthRepository } from '@/src/auth/types';

export { authRepository, backendRepository, createRuntimeRepositories };

/** Compatibility helper for callers that need an isolated auth repository. */
export function createAuthRepository(): AuthRepository {
  return createRuntimeRepositories().authRepository;
}
