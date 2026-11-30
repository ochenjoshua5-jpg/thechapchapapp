import type { KeyValueStorage } from '@/src/auth/storage';

export const UGC_COMPOSER_DRAFT_KEY_PREFIX = 'chapchap.ugc.composer.draft.v1.';

export function getUgcComposerDraftKey(userId: string): string | null {
  if (!userId || userId.trim().length === 0 || userId.length > 128) return null;
  return `${UGC_COMPOSER_DRAFT_KEY_PREFIX}${encodeURIComponent(userId)}`;
}

export async function clearUgcComposerDraft(storage: KeyValueStorage, userId: string): Promise<void> {
  const key = getUgcComposerDraftKey(userId);
  if (key) await storage.removeItem(key);
}
