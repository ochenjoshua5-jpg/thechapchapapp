import type { SupabaseClient } from '@supabase/supabase-js';

import { SafetyFailure, invalidSafetyInputFailure, safetyUnavailableFailure } from '@/src/safety/errors';
import type {
  SafetyBlockedUser,
  SafetyCentreSnapshot,
  SafetyReportCategory,
  SafetyReportResult,
  SafetyReportStatus,
  SafetyReportStatusItem,
  SafetyRepository,
  SafetyTarget,
} from '@/src/safety/types';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const GROUP_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;
const MAX_DETAILS_LENGTH = 500;
const CATEGORIES: readonly SafetyReportCategory[] = [
  'harassment', 'bullying', 'inappropriate_content', 'spam',
  'impersonation', 'dangerous_content', 'other',
];
const REPORT_STATUSES: readonly SafetyReportStatus[] = ['open', 'actioned', 'dismissed'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateTarget(target: SafetyTarget): void {
  if (!target || (target.type !== 'profile' && target.type !== 'post' && target.type !== 'group')) {
    throw invalidSafetyInputFailure();
  }
  if (typeof target.id !== 'string' || target.id.trim() !== target.id || target.id.length < 1 || target.id.length > 80) {
    throw invalidSafetyInputFailure();
  }
  if (target.type === 'group' ? !GROUP_ID_PATTERN.test(target.id) : !UUID_PATTERN.test(target.id)) {
    throw invalidSafetyInputFailure();
  }
  if (typeof target.label !== 'string' || target.label.length > 120) throw invalidSafetyInputFailure();
}

function validateCategory(category: SafetyReportCategory): void {
  if (!CATEGORIES.includes(category)) throw invalidSafetyInputFailure();
}

function validateDetails(details: string | undefined): string | null {
  if (details === undefined) return null;
  if (typeof details !== 'string') throw invalidSafetyInputFailure();
  if (/[\u0000-\u001f\u007f-\u009f]/.test(details)) throw invalidSafetyInputFailure();
  const normalized = details.trim();
  if (
    Array.from(normalized).length > MAX_DETAILS_LENGTH
  ) throw invalidSafetyInputFailure();
  return normalized.length === 0 ? null : normalized;
}

function requireUuid(value: unknown): string {
  if (typeof value !== 'string' || !UUID_PATTERN.test(value)) throw invalidDataFailure();
  return value;
}

function requireTimestamp(value: unknown): string {
  if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) throw invalidDataFailure();
  return value;
}

function invalidDataFailure(): SafetyFailure {
  return new SafetyFailure('INVALID_DATA', 'The Safety Centre returned unexpected data. Refresh and try again.');
}

function toReportStatus(value: unknown): SafetyReportStatusItem {
  if (!isRecord(value) || typeof value.status !== 'string' || !REPORT_STATUSES.includes(value.status as SafetyReportStatus)) {
    throw invalidDataFailure();
  }
  return {
    reportId: requireUuid(value.reportId),
    status: value.status as SafetyReportStatus,
    createdAt: requireTimestamp(value.createdAt),
    updatedAt: requireTimestamp(value.updatedAt),
  };
}

function toBlockedUser(value: unknown): SafetyBlockedUser {
  if (!isRecord(value) || typeof value.displayName !== 'string') throw invalidDataFailure();
  const displayName = value.displayName.trim();
  if (displayName.length < 1 || Array.from(displayName).length > 40) throw invalidDataFailure();
  return { userId: requireUuid(value.userId), displayName };
}

function toSafetyCentre(value: unknown): SafetyCentreSnapshot {
  if (!isRecord(value) || !Array.isArray(value.reports) || !Array.isArray(value.blockedUsers)) {
    throw invalidDataFailure();
  }
  const reports = value.reports.map(toReportStatus);
  const blockedUsers = value.blockedUsers.map(toBlockedUser);
  if (
    reports.length > 100
    || new Set(reports.map((item) => item.reportId)).size !== reports.length
    || new Set(blockedUsers.map((item) => item.userId)).size !== blockedUsers.length
  ) throw invalidDataFailure();
  return { reports, blockedUsers };
}

function toReportResult(value: unknown): SafetyReportResult {
  if (!isRecord(value) || value.status !== 'open' || typeof value.blocked !== 'boolean') {
    throw invalidDataFailure();
  }
  return {
    reportId: requireUuid(value.reportId),
    status: 'open',
    createdAt: requireTimestamp(value.createdAt),
    blocked: value.blocked,
  };
}

function mapSafetyError(error: unknown): SafetyFailure {
  if (isRecord(error) && typeof error.code === 'string') {
    const message = typeof error.message === 'string' ? error.message.toLowerCase() : '';
    if (error.code === '42501') {
      return new SafetyFailure(
        message.includes('authentication required')
          ? 'NOT_AUTHENTICATED'
          : 'FORBIDDEN',
        message.includes('authentication required')
          ? 'Sign in to use the Safety Centre.'
          : 'That safety action is not available for this item or account.',
      );
    }
    if (error.code === '22023') {
      return invalidSafetyInputFailure();
    }
    if (error.code === 'P0001') {
      return new SafetyFailure('RATE_LIMITED', 'Too many safety actions were sent recently. Try again later.', true);
    }
    if (error.code === 'P0002') {
      return new SafetyFailure('NOT_FOUND', 'That report or item is no longer available.');
    }
    if (error.code === '23505') {
      return new SafetyFailure('FORBIDDEN', 'That report has already been reviewed.');
    }
  }
  return safetyUnavailableFailure();
}

/** Authenticated allow-listed RPC adapter; report evidence never enters reporter or subject DTOs. */
export class LocalSupabaseSafetyRepository implements SafetyRepository {
  constructor(private readonly client: SupabaseClient) {}

  async getTargetCapabilities(target: SafetyTarget): Promise<{ canBlock: boolean }> {
    validateTarget(target);
    const { data, error } = await this.client.rpc('get_safety_target_capabilities', {
      p_target_type: target.type,
      p_target_id: target.id,
    });
    if (error) throw mapSafetyError(error);
    if (!isRecord(data) || typeof data.canBlock !== 'boolean') throw invalidDataFailure();
    return { canBlock: data.canBlock };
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
    const { data, error } = await this.client.rpc('create_safety_report', {
      p_target_type: input.target.type,
      p_target_id: input.target.id,
      p_category: input.category,
      p_details: details,
      p_block_subject: input.blockSubject,
    });
    if (error) throw mapSafetyError(error);
    return toReportResult(data as unknown);
  }

  async blockTarget(target: SafetyTarget): Promise<{ blocked: true }> {
    validateTarget(target);
    const { data, error } = await this.client.rpc('block_safety_target', {
      p_target_type: target.type,
      p_target_id: target.id,
    });
    if (error) throw mapSafetyError(error);
    if (!isRecord(data) || data.blocked !== true) throw invalidDataFailure();
    return { blocked: true };
  }

  async unblockUser(userId: string): Promise<{ unblocked: boolean }> {
    if (typeof userId !== 'string' || !UUID_PATTERN.test(userId)) throw invalidSafetyInputFailure();
    const { data, error } = await this.client.rpc('unblock_safety_user', { p_blocked_user_id: userId });
    if (error) throw mapSafetyError(error);
    if (!isRecord(data) || typeof data.unblocked !== 'boolean') throw invalidDataFailure();
    return { unblocked: data.unblocked };
  }

  async getMySafetyCentre(): Promise<SafetyCentreSnapshot> {
    const { data, error } = await this.client.rpc('get_my_safety_centre');
    if (error) throw mapSafetyError(error);
    return toSafetyCentre(data as unknown);
  }
}
