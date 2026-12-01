import type { KeyValueStorage } from '@/src/auth/storage';
import { clearDemoConnectionPair } from '@/src/connections/demoStorage';
import { SafetyFailure, invalidSafetyInputFailure } from '@/src/safety/errors';
import {
  DEMO_GROUP_IDS,
  DEMO_POST_AUTHOR_BY_ID,
  DEMO_SAFETY_PEOPLE,
} from '@/src/safety/demoData';
import type {
  SafetyCentreSnapshot,
  SafetyReportCategory,
  SafetyReportResult,
  SafetyRepository,
  SafetyTarget,
} from '@/src/safety/types';

export const DEMO_SAFETY_STORAGE_KEY = 'chapchap.safety.demo.v1';
const MAX_DETAILS_LENGTH = 500;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CATEGORY_VALUES: readonly SafetyReportCategory[] = [
  'harassment', 'bullying', 'inappropriate_content', 'spam',
  'impersonation', 'dangerous_content', 'other',
];

const PEOPLE_BY_ID = new Map<string, (typeof DEMO_SAFETY_PEOPLE)[number]>(DEMO_SAFETY_PEOPLE.map((person) => [person.userId, person]));
type RateEvent = { operation: 'report' | 'block'; createdAt: string };
type StoredReport = {
  reportId: string;
  targetType: SafetyTarget['type'];
  targetId: string;
  category: SafetyReportCategory;
  details: string | null;
  status: 'open' | 'actioned' | 'dismissed';
  createdAt: string;
  updatedAt: string;
};
type DemoState = {
  version: 1;
  nextId: number;
  reports: StoredReport[];
  blockedUserIds: string[];
  rateEvents: RateEvent[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function isStoredReport(value: unknown): value is StoredReport {
  return isRecord(value)
    && typeof value.reportId === 'string' && UUID_PATTERN.test(value.reportId)
    && (value.targetType === 'profile' || value.targetType === 'post' || value.targetType === 'group')
    && typeof value.targetId === 'string' && value.targetId.length > 0 && value.targetId.length <= 80
    && typeof value.category === 'string' && CATEGORY_VALUES.includes(value.category as SafetyReportCategory)
    && (value.details === null || typeof value.details === 'string' && Array.from(value.details).length <= MAX_DETAILS_LENGTH)
    && (value.status === 'open' || value.status === 'actioned' || value.status === 'dismissed')
    && isDate(value.createdAt) && isDate(value.updatedAt);
}

function parseState(value: unknown): DemoState | null {
  if (
    !isRecord(value)
    || value.version !== 1
    || !Number.isInteger(value.nextId)
    || (value.nextId as number) < 901000
    || !Array.isArray(value.reports)
    || !Array.isArray(value.blockedUserIds)
    || !value.blockedUserIds.every((id) => typeof id === 'string' && PEOPLE_BY_ID.has(id))
    || !Array.isArray(value.rateEvents)
    || !value.reports.every(isStoredReport)
    || !value.rateEvents.every((event) => isRecord(event)
      && (event.operation === 'report' || event.operation === 'block')
      && isDate(event.createdAt))
  ) return null;

  const reportIds = (value.reports as StoredReport[]).map((report) => report.reportId);
  if (new Set(reportIds).size !== reportIds.length || new Set(value.blockedUserIds as string[]).size !== value.blockedUserIds.length) {
    return null;
  }
  return {
    version: 1,
    nextId: value.nextId as number,
    reports: value.reports as StoredReport[],
    blockedUserIds: value.blockedUserIds as string[],
    rateEvents: value.rateEvents as RateEvent[],
  };
}

function emptyState(): DemoState {
  return { version: 1, nextId: 901000, reports: [], blockedUserIds: [], rateEvents: [] };
}

async function readState(storage: KeyValueStorage): Promise<DemoState> {
  try {
    const raw = await storage.getItem(DEMO_SAFETY_STORAGE_KEY);
    if (raw === null) return emptyState();
    return parseState(JSON.parse(raw)) ?? emptyState();
  } catch {
    return emptyState();
  }
}

/** Shared demo-only read used by Discover, Feed and Connections to apply the same block state. */
export async function getDemoBlockedUserIds(storage: KeyValueStorage): Promise<readonly string[]> {
  const state = await readState(storage);
  return [...state.blockedUserIds];
}

function resolveSubject(target: SafetyTarget): string | null {
  if (target.type === 'profile') {
    return PEOPLE_BY_ID.has(target.id) ? target.id : null;
  }
  if (target.type === 'post') return DEMO_POST_AUTHOR_BY_ID[target.id] ?? null;
  // Demo discovery groups are platform-curated fixtures, not person-authored groups.
  return null;
}

function isKnownTarget(target: SafetyTarget): boolean {
  if (target.type === 'profile') return PEOPLE_BY_ID.has(target.id);
  if (target.type === 'post') return Object.hasOwn(DEMO_POST_AUTHOR_BY_ID, target.id);
  return DEMO_GROUP_IDS.includes(target.id as (typeof DEMO_GROUP_IDS)[number]);
}

function validateTarget(target: SafetyTarget): void {
  if (
    !target
    || (target.type !== 'profile' && target.type !== 'post' && target.type !== 'group')
    || typeof target.id !== 'string'
    || target.id.length < 1
    || target.id.length > 80
    || target.id.trim() !== target.id
    || /[\u0000-\u001f\u007f]/.test(target.id)
    || !isKnownTarget(target)
  ) throw invalidSafetyInputFailure();
}

function validateCategory(category: SafetyReportCategory): void {
  if (!CATEGORY_VALUES.includes(category)) throw invalidSafetyInputFailure();
}

function validateDetails(value: string | undefined): string | null {
  if (value === undefined) return null;
  if (typeof value !== 'string') throw invalidSafetyInputFailure();
  if (/[\u0000-\u001f\u007f-\u009f]/.test(value)) throw invalidSafetyInputFailure();
  const trimmed = value.trim();
  if (
    Array.from(trimmed).length > MAX_DETAILS_LENGTH
  ) throw invalidSafetyInputFailure();
  return trimmed.length > 0 ? trimmed : null;
}

function enforceRateLimit(state: DemoState, operation: RateEvent['operation'], limit: number): void {
  const windowStart = Date.now() - 60 * 60 * 1000;
  state.rateEvents = state.rateEvents.filter((event) => Date.parse(event.createdAt) >= windowStart);
  const recent = state.rateEvents.filter((event) => event.operation === operation).length;
  if (recent >= limit) {
    throw new SafetyFailure('RATE_LIMITED', 'Too many safety actions were sent recently. Try again later.', true);
  }
  state.rateEvents.push({ operation, createdAt: new Date().toISOString() });
}

function nextUuid(sequence: number): string {
  return `00000000-0000-4000-8000-${sequence.toString().padStart(12, '0')}`;
}

/** Device-local synthetic implementation. Demo reports never reach a moderator or another device. */
export class DemoSafetyRepository implements SafetyRepository {
  private operationQueue: Promise<void> = Promise.resolve();

  constructor(private readonly storage: KeyValueStorage) {}

  async getTargetCapabilities(target: SafetyTarget): Promise<{ canBlock: boolean }> {
    validateTarget(target);
    return { canBlock: resolveSubject(target) !== null };
  }

  async createReport(input: {
    target: SafetyTarget;
    category: SafetyReportCategory;
    details?: string;
    blockSubject: boolean;
  }): Promise<SafetyReportResult> {
    validateTarget(input.target);
    validateCategory(input.category);
    const details = validateDetails(input.details);
    if (typeof input.blockSubject !== 'boolean') throw invalidSafetyInputFailure();
    const subjectUserId = resolveSubject(input.target);
    if (input.blockSubject && subjectUserId === null) {
      throw new SafetyFailure('INVALID_INPUT', 'This item is not linked to a person who can be blocked.');
    }

    return this.mutate((state) => {
      enforceRateLimit(state, 'report', 5);
      if (input.blockSubject && subjectUserId) {
        enforceRateLimit(state, 'block', 30);
        if (!state.blockedUserIds.includes(subjectUserId)) state.blockedUserIds.push(subjectUserId);
      }
      const createdAt = new Date().toISOString();
      const reportId = nextUuid(state.nextId++);
      state.reports.push({
        reportId,
        targetType: input.target.type,
        targetId: input.target.id,
        category: input.category,
        details,
        status: 'open',
        createdAt,
        updatedAt: createdAt,
      });
      return { reportId, status: 'open', createdAt, blocked: input.blockSubject };
    });
  }

  async blockTarget(target: SafetyTarget): Promise<{ blocked: true }> {
    validateTarget(target);
    const subjectUserId = resolveSubject(target);
    if (!subjectUserId) {
      throw new SafetyFailure('FORBIDDEN', 'This item is not linked to a person who can be blocked.');
    }
    return this.mutate((state) => {
      enforceRateLimit(state, 'block', 30);
      if (!state.blockedUserIds.includes(subjectUserId)) state.blockedUserIds.push(subjectUserId);
      return { blocked: true as const };
    });
  }

  async unblockUser(userId: string): Promise<{ unblocked: boolean }> {
    if (typeof userId !== 'string' || !UUID_PATTERN.test(userId) || !PEOPLE_BY_ID.has(userId)) {
      throw invalidSafetyInputFailure();
    }
    if ((await readState(this.storage)).blockedUserIds.includes(userId)) {
      await clearDemoConnectionPair(this.storage, userId);
    }
    return this.mutate((state) => {
      enforceRateLimit(state, 'block', 30);
      const previousCount = state.blockedUserIds.length;
      state.blockedUserIds = state.blockedUserIds.filter((blockedId) => blockedId !== userId);
      return { unblocked: state.blockedUserIds.length !== previousCount };
    });
  }

  async getMySafetyCentre(): Promise<SafetyCentreSnapshot> {
    const state = await readState(this.storage);
    const reports = state.reports
      .slice()
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt) || right.reportId.localeCompare(left.reportId))
      .slice(0, 100)
      .map(({ reportId, status, createdAt, updatedAt }) => ({ reportId, status, createdAt, updatedAt }));
    const blockedUsers = state.blockedUserIds
      .map((userId) => {
        const person = PEOPLE_BY_ID.get(userId);
        return person ? { userId, displayName: person.displayName } : null;
      })
      .filter((person): person is NonNullable<typeof person> => person !== null);
    return { reports, blockedUsers };
  }

  private async mutate<T>(operation: (state: DemoState) => T): Promise<T> {
    let result!: T;
    const work = this.operationQueue.then(async () => {
      const state = await readState(this.storage);
      result = operation(state);
      await this.storage.setItem(DEMO_SAFETY_STORAGE_KEY, JSON.stringify(state));
    });
    this.operationQueue = work.then(() => undefined, () => undefined);
    await work;
    return result;
  }
}
