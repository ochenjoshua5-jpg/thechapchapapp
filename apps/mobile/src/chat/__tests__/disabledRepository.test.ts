import { ChatFailure } from '@/src/chat/errors';
import { DisabledChatRepository } from '@/src/chat/disabledRepository';

describe('disabled chat repository', () => {
  it('fails closed for every conversation read and write', async () => {
    const repository = new DisabledChatRepository();
    const results = await Promise.allSettled([
      repository.listConversations(),
      repository.getConversation('00000000-0000-4000-8000-000000000001'),
      repository.markRead('00000000-0000-4000-8000-000000000001'),
      repository.sendMessage({
        conversationId: '00000000-0000-4000-8000-000000000001',
        body: 'Not allowed',
        idempotencyKey: '10000000-0000-4000-8000-000000000001',
      }),
    ]);

    expect(repository.mode).toBe('disabled');
    expect(results).toHaveLength(4);
    results.forEach((result) => {
      expect(result.status).toBe('rejected');
      if (result.status === 'rejected') {
        expect(result.reason).toBeInstanceOf(ChatFailure);
        expect(result.reason.code).toBe('DISABLED');
      }
    });
  });
});
