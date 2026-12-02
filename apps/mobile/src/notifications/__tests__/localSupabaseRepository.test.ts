import type { SupabaseClient } from '@supabase/supabase-js';
import { LocalSupabaseNotificationsRepository } from '@/src/notifications/localSupabaseRepository';

const id = '00000000-0000-4000-8000-000000000001';
const row = { id, user_id: 'private', kind: 'mukwano_request', title: 'New request', body: 'A request arrived.',
  target_route: 'mukwanos', is_read: false, created_at: '2026-12-02T00:00:00Z' };

describe('Supabase notifications', () => {
  it('projects allowlisted notices and marks the selected notice read', async () => {
    const rpc = jest.fn().mockResolvedValueOnce({ data: [row], error: null })
      .mockResolvedValueOnce({ data: null, error: null }).mockResolvedValueOnce({ data: [{ ...row, is_read: true }], error: null });
    const repository = new LocalSupabaseNotificationsRepository({ rpc } as unknown as SupabaseClient);
    const result = await repository.listNotifications();
    expect(result).toEqual([{ id, kind: 'community', title: row.title, body: row.body, targetRoute: 'mukwanos', isRead: false, createdAt: row.created_at }]);
    expect((await repository.markRead(id))[0]?.isRead).toBe(true);
    expect(rpc).toHaveBeenCalledWith('mark_notification_read', { p_notification_id: id });
  });
  it('rejects unknown routes and malformed identifiers', async () => {
    const rpc = jest.fn().mockResolvedValue({ data: [{ ...row, target_route: 'https://example.com' }], error: null });
    const repository = new LocalSupabaseNotificationsRepository({ rpc } as unknown as SupabaseClient);
    await expect(repository.listNotifications()).rejects.toMatchObject({ code: 'INVALID_DATA' });
    await expect(repository.markRead('invalid')).rejects.toMatchObject({ code: 'INVALID_INPUT' });
  });
});
