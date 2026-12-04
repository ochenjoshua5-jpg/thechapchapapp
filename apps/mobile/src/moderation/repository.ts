import type { SupabaseClient } from '@supabase/supabase-js';

export type ReviewReport = {
  reportId: string;
  targetType: 'post' | 'group' | 'profile';
  category: string;
  details: string | null;
  subjectUserId: string | null;
};
export type ReviewDecision = 'remove_content' | 'dismiss' | 'suspend_account';
export type ReportStatusFilter = 'open' | 'actioned' | 'dismissed' | 'all';
export type ReportTargetFilter = 'post' | 'profile' | 'group' | null;
export type ReportQueueCursor = { createdAt: string; reportId: string };
export type ReportQueuePage = { reports: ReviewReport[]; hasMore: boolean; nextCursor: ReportQueueCursor | null };
export type ModerationRepository = {
  amIModerator(): Promise<boolean>;
  listReports(input?: { status?: ReportStatusFilter; targetType?: ReportTargetFilter; cursor?: ReportQueueCursor | null; pageSize?: number }): Promise<ReportQueuePage>;
  inspect(reportId: string): Promise<{ targetType: string; body: string | null; profile: InspectedProfile | null }>;
  review(reportId: string, decision: ReviewDecision): Promise<void>;
};
export type InspectedProfile = { userId: string; displayName: string; campusSlug: string | null; accountStatus: string };
const STATUS_FILTERS = ['open', 'actioned', 'dismissed', 'all'] as const;
const TARGET_FILTERS = ['post', 'profile', 'group'] as const;
const MAX_PAGE_SIZE = 50;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const failure = () => new Error('Moderation service unavailable. Please try again.');
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
function parseReport(v: unknown): ReviewReport {
  if (!record(v) || typeof v.reportId !== 'string' || !uuid.test(v.reportId)
    || (v.targetType !== 'post' && v.targetType !== 'profile' && v.targetType !== 'group')
    || typeof v.category !== 'string' || v.category.length > 100
    || !(v.details === null || typeof v.details === 'string' && v.details.length <= 500)
    || !(v.subjectUserId === null || typeof v.subjectUserId === 'string' && uuid.test(v.subjectUserId))) throw failure();
  return { reportId: v.reportId, targetType: v.targetType, category: v.category,
    details: v.details as string | null, subjectUserId: v.subjectUserId as string | null };
}
function parseInspectedProfile(v: Record<string, unknown>): InspectedProfile {
  if (typeof v.userId !== 'string' || !uuid.test(v.userId) || typeof v.displayName !== 'string' || v.displayName.length > 40
    || !(v.campusSlug === null || typeof v.campusSlug === 'string') || typeof v.accountStatus !== 'string') throw failure();
  return { userId: v.userId, displayName: v.displayName, campusSlug: v.campusSlug as string | null, accountStatus: v.accountStatus };
}

export class SupabaseModerationRepository implements ModerationRepository {
  constructor(private readonly client: SupabaseClient) {}
  async amIModerator() {
    const { data, error } = await this.client.rpc('am_i_safety_moderator');
    if (error || typeof data !== 'boolean') throw failure();
    return data;
  }
  async listReports(input: { status?: ReportStatusFilter; targetType?: ReportTargetFilter; cursor?: ReportQueueCursor | null; pageSize?: number } = {}): Promise<ReportQueuePage> {
    const status = input.status ?? 'open';
    const targetType = input.targetType ?? null;
    const pageSize = Math.min(Math.max(input.pageSize ?? 25, 1), MAX_PAGE_SIZE);
    if (!(STATUS_FILTERS as readonly string[]).includes(status)) throw failure();
    if (targetType !== null && !(TARGET_FILTERS as readonly string[]).includes(targetType)) throw failure();
    if (input.cursor && (!uuid.test(input.cursor.reportId) || Number.isNaN(Date.parse(input.cursor.createdAt)))) throw failure();
    const { data, error } = await this.client.rpc('list_safety_reports', {
      p_status: status,
      p_target_type: targetType,
      p_after_created_at: input.cursor?.createdAt ?? null,
      p_after_report_id: input.cursor?.reportId ?? null,
      p_page_size: pageSize,
    });
    if (error || !record(data) || !Array.isArray(data.reports) || data.reports.length > pageSize || typeof data.hasMore !== 'boolean') throw failure();
    const nextCursor = record(data.nextCursor) && typeof data.nextCursor.createdAt === 'string' && typeof data.nextCursor.reportId === 'string'
      && uuid.test(data.nextCursor.reportId)
      ? { createdAt: data.nextCursor.createdAt, reportId: data.nextCursor.reportId }
      : null;
    return { reports: data.reports.map(parseReport), hasMore: data.hasMore, nextCursor: data.hasMore ? nextCursor : null };
  }
  async inspect(reportId: string) {
    if (!uuid.test(reportId)) throw failure();
    const { data, error } = await this.client.rpc('inspect_safety_report_content', { p_report_id: reportId });
    if (error || !record(data) || !['post', 'group', 'profile'].includes(String(data.targetType))
      || !(data.body === null || typeof data.body === 'string' && data.body.length <= 1000)) throw failure();
    const profile = record(data.profile) ? parseInspectedProfile(data.profile) : null;
    return { targetType: data.targetType as string, body: data.body as string | null, profile };
  }
  async review(reportId: string, decision: ReviewDecision) {
    if (!uuid.test(reportId) || !['remove_content', 'dismiss', 'suspend_account'].includes(decision)) throw failure();
    const { error } = await this.client.rpc('review_safety_report', { p_report_id: reportId, p_decision: decision, p_moderator_note: null });
    if (error) throw failure();
  }
}
