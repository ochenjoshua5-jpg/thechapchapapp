import { fireEvent, render } from '@testing-library/react-native';

import { PollCard } from '@/src/components/feed/PollCard';
import type { CampusFeedItem } from '@/src/ugc/types';

const poll: CampusFeedItem = {
  id: '00000000-0000-4000-8000-000000000102',
  kind: 'poll',
  body: 'Which subject would you like to review?',
  createdAt: '2026-11-29T08:30:00.000Z',
  moderationState: 'approved',
  options: [
    { id: '00000000-0000-4000-8000-000000000103', position: 1, text: 'Mathematics' },
    { id: '00000000-0000-4000-8000-000000000104', position: 2, text: 'Biology' },
  ],
};

describe('PollCard', () => {
  it('exposes each full-width option as a radio and invokes the selected option', async () => {
    const onVote = jest.fn();
    const { getByRole } = await render(<PollCard onVote={onVote} post={poll} />);
    const option = getByRole('radio', { name: 'Vote for Mathematics' });

    expect(option.props.accessibilityState).toMatchObject({ checked: false, disabled: false });
    await fireEvent.press(option);
    expect(onVote).toHaveBeenCalledWith(poll.options[0]?.id);
  });

  it('marks a saved vote checked, disables further choices, and exposes feedback', async () => {
    const onVote = jest.fn();
    const { getByRole, getByText } = await render(
      <PollCard
        onVote={onVote}
        post={poll}
        voteState={{
          optionId: poll.options[0]!.id,
          idempotencyKey: '00000000-0000-4000-8000-000000000301',
          status: 'saved',
        }}
      />,
    );

    expect(getByRole('radio', { name: 'You voted for Mathematics' }).props.accessibilityState)
      .toMatchObject({ checked: true, disabled: true });
    expect(getByRole('radio', { name: 'Vote for Biology' }).props.accessibilityState.disabled).toBe(true);
    expect(getByText('Your vote is recorded. Poll totals are not shared in this feed.')).toBeTruthy();
  });
});
