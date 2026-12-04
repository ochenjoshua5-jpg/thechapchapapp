import type { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseModerationRepository } from '@/src/moderation/repository';

const reportId = '00000000-0000-4000-8000-000000000111';
const nextId = '00000000-0000-4000-8000-000000000222';

const report = {
  reportId,
  reporterUserId: '00000000-0000-4000-8000-000000000333',
  targetType: 'post',
  targetId: '00000000-0000-4000-8000-000000000444',
  subjectUserId: '00000000-0000-4000-8000-000000000112',
  category: 'spam',
  details: null,
  status: 'open',
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
};

it('checks the server for role access and uses only audited review RPCs', async () => {
  const rpc = jest.fn()
    .mockResolvedValueOnce({ data: true, error: null })
    .mockResolvedValueOnce({ data: { reports: [], hasMore: false, nextCursor: null }, error: null })
    .mockResolvedValueOnce({ data: {}, error: null });
  const repo = new SupabaseModerationRepository({ rpc } as unknown as SupabaseClient);
  expect(await repo.amIModerator()).toBe(true);
  expect(await repo.listReports()).toEqual({ reports: [], hasMore: false, nextCursor: null });
  await repo.review('00000000-0000-4000-8000-000000000111', 'dismiss');
  expect(rpc).toHaveBeenCalledWith('review_safety_report', expect.objectContaining({ p_decision: 'dismiss' }));
});

it('pages the queue with keyset cursor, status and type filters, and never requests more than 50 rows', async () => {
  const rpc = jest.fn().mockResolvedValue({
    data: { reports: [report], hasMore: true, nextCursor: { createdAt: report.createdAt, reportId } },
    error: null,
  });
  const repo = new SupabaseModerationRepository({ rpc } as unknown as SupabaseClient);

  const page = await repo.listReports({
    status: 'actioned',
    targetType: 'post',
    cursor: { createdAt: '2026-10-31T09:00:00.000Z', reportId: nextId },
    pageSize: 500,
  });

  expect(rpc).toHaveBeenCalledWith('list_safety_reports', {
    p_status: 'actioned',
    p_target_type: 'post',
    p_after_created_at: '2026-10-31T09:00:00.000Z',
    p_after_report_id: nextId,
    p_page_size: 50,
  });
  expect(page.hasMore).toBe(true);
  expect(page.nextCursor).toEqual({ createdAt: report.createdAt, reportId });
  expect(page.reports[0]).toMatchObject({ reportId, targetType: 'post', category: 'spam' });
});

it('rejects an unknown filter before calling the server', async () => {
  const rpc = jest.fn();
  const repo = new SupabaseModerationRepository({ rpc } as unknown as SupabaseClient);

  await expect(repo.listReports({ status: 'everything' as never })).rejects.toThrow();
  await expect(repo.listReports({ targetType: 'account' as never })).rejects.toThrow();
  expect(rpc).not.toHaveBeenCalled();
});

it('fails closed when the server omits the paging flag', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: { reports: [] }, error: null });
  const repo = new SupabaseModerationRepository({ rpc } as unknown as SupabaseClient);

  await expect(repo.listReports()).rejects.toThrow();
});

it('maps a profile inspection to the safe fields only', async () => {
  const rpc = jest.fn().mockResolvedValue({
    data: {
      targetType: 'profile',
      body: null,
      profile: { userId: nextId, displayName: 'Ari', campusSlug: null, accountStatus: 'active', email: 'leak@example.test' },
    },
    error: null,
  });
  const repo = new SupabaseModerationRepository({ rpc } as unknown as SupabaseClient);

  const result = await repo.inspect(reportId);
  expect(result.profile).toEqual({ userId: nextId, displayName: 'Ari', campusSlug: null, accountStatus: 'active' });
  expect(JSON.stringify(result)).not.toContain('leak@example.test');
});

it('fails closed on an invalid authorization result', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: 'true', error: null });
  const repo = new SupabaseModerationRepository({ rpc } as unknown as SupabaseClient);
  await expect(repo.amIModerator()).rejects.toThrow();
});
