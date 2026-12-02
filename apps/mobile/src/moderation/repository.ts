import type { SupabaseClient } from '@supabase/supabase-js';

export type ReviewReport = {
  reportId: string;
  targetType: 'post' | 'group' | 'profile';
  category: string;
  details: string | null;
  subjectUserId: string | null;
};
export type ReviewDecision = 'remove_content' | 'dismiss' | 'suspend_account';
export type ModerationRepository = {
  amIModerator(): Promise<boolean>;
  listReports(): Promise<ReviewReport[]>;
  inspect(reportId: string): Promise<{ targetType: string; body: string | null }>;
  review(reportId: string, decision: ReviewDecision): Promise<void>;
};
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
export class SupabaseModerationRepository implements ModerationRepository {
  constructor(private readonly client: SupabaseClient) {}
  async amIModerator() {
    const { data, error } = await this.client.rpc('am_i_safety_moderator');
    if (error || typeof data !== 'boolean') throw failure();
    return data;
  }
  async listReports() {
    const { data, error } = await this.client.rpc('get_safety_review_queue', { p_status: 'open', p_page_size: 50 });
    if (error || !record(data) || !Array.isArray(data.reports) || data.reports.length > 50) throw failure();
    return data.reports.map(parseReport);
  }
  async inspect(reportId: string) {
    if (!uuid.test(reportId)) throw failure();
    const { data, error } = await this.client.rpc('inspect_safety_report_content', { p_report_id: reportId });
    if (error || !record(data) || !['post', 'group', 'profile'].includes(String(data.targetType))
      || !(data.body === null || typeof data.body === 'string' && data.body.length <= 1000)) throw failure();
    return { targetType: data.targetType as string, body: data.body as string | null };
  }
  async review(reportId: string, decision: ReviewDecision) {
    if (!uuid.test(reportId) || !['remove_content', 'dismiss', 'suspend_account'].includes(decision)) throw failure();
    const { error } = await this.client.rpc('review_safety_report', { p_report_id: reportId, p_decision: decision, p_moderator_note: null });
    if (error) throw failure();
  }
}
