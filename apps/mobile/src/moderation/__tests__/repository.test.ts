import type { SupabaseClient } from '@supabase/supabase-js';
import { SupabaseModerationRepository } from '@/src/moderation/repository';

it('checks the server for role access and uses only audited review RPCs', async () => {
  const rpc = jest.fn().mockResolvedValueOnce({ data: true, error: null }).mockResolvedValueOnce({ data: { reports: [] }, error: null }).mockResolvedValueOnce({ data: {}, error: null });
  const repo = new SupabaseModerationRepository({ rpc } as unknown as SupabaseClient);
  expect(await repo.amIModerator()).toBe(true);
  expect(await repo.listReports()).toEqual([]);
  await repo.review('00000000-0000-4000-8000-000000000111', 'dismiss');
  expect(rpc).toHaveBeenCalledWith('review_safety_report', expect.objectContaining({ p_decision: 'dismiss' }));
});
it('fails closed on an invalid authorization result', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: 'true', error: null });
  const repo = new SupabaseModerationRepository({ rpc } as unknown as SupabaseClient);
  await expect(repo.amIModerator()).rejects.toThrow();
});
