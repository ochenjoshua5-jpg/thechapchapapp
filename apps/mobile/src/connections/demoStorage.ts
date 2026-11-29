import type { KeyValueStorage } from '@/src/auth/storage';
import { DEMO_USER_ID } from '@/src/auth/demoAuthRepository';

export const DEMO_CONNECTIONS_STORAGE_KEY = 'chapchap.connections.demo.v1';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Rejects the current demo user's relationship rows before a block is removed. */
export async function clearDemoConnectionPair(storage: KeyValueStorage, otherUserId: string): Promise<void> {
  const raw = await storage.getItem(DEMO_CONNECTIONS_STORAGE_KEY);
  if (raw === null) return;

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return;
  }
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.requests)) return;

  const respondedAt = new Date().toISOString();
  let changed = false;
  for (const request of value.requests) {
    if (!isRecord(request)) continue;
    const isPair = request.requesterUserId === DEMO_USER_ID && request.recipientUserId === otherUserId
      || request.requesterUserId === otherUserId && request.recipientUserId === DEMO_USER_ID;
    if (isPair && (request.status === 'pending' || request.status === 'accepted')) {
      request.status = 'rejected';
      request.respondedAt = respondedAt;
      changed = true;
    }
  }

  if (changed) await storage.setItem(DEMO_CONNECTIONS_STORAGE_KEY, JSON.stringify(value));
}
