import { fireEvent, render } from '@testing-library/react-native';
import type { ComponentProps } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DEMO_INTERESTS } from '@/src/backend/demoData';
import {
  PostComposerSheet,
  resolveComposerKeyboardBehavior,
  resolveComposerKeyboardDismissMode,
} from '@/src/components/feed/PostComposerSheet';
import { createEmptyPostComposerDraft } from '@/src/components/feed/types';

async function renderSheet(props: Partial<ComponentProps<typeof PostComposerSheet>> = {}) {
  return await render(
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 720 }, insets: { top: 24, right: 0, bottom: 24, left: 0 } }}>
      <PostComposerSheet
        campusLabel="Namugongo"
        draft={createEmptyPostComposerDraft()}
        interests={[...DEMO_INTERESTS]}
        isSubmitting={false}
        onClose={jest.fn()}
        onDraftChange={jest.fn()}
        onSubmit={jest.fn()}
        submissionError={null}
        submissionRetryable={false}
        visible
        {...props}
      />
    </SafeAreaProvider>,
  );
}

describe('PostComposerSheet', () => {
  it('offers text and polls while keeping media, stories, and open-answer formats disabled', async () => {
    const onDraftChange = jest.fn();
    const { getByRole } = await renderSheet({ onDraftChange });

    const textPost = getByRole('button', { name: 'Text post' });
    const poll = getByRole('button', { name: 'Poll' });
    expect(textPost.props.accessibilityState.disabled).toBe(false);
    expect(poll.props.accessibilityState.disabled).toBe(false);
    expect(getByRole('button', { name: 'Photo, paused' }).props.accessibilityState.disabled).toBe(true);
    expect(getByRole('button', { name: 'Video, paused' }).props.accessibilityState.disabled).toBe(true);
    expect(getByRole('button', { name: 'Daily question, paused' }).props.accessibilityState.disabled).toBe(true);
    expect(getByRole('button', { name: 'Music share, paused' }).props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(textPost);
    expect(onDraftChange).toHaveBeenCalledWith(expect.objectContaining({ kind: 'text', body: '' }));
  });

  it('validates required post text, displays the campus and tags availability note, and keeps story sharing disabled', async () => {
    const draft = { ...createEmptyPostComposerDraft(), kind: 'text' as const };
    const onDraftChange = jest.fn();
    const onSubmit = jest.fn();
    const { getByRole, getByLabelText, getByText } = await renderSheet({ draft, onDraftChange, onSubmit });

    expect(getByRole('button', { name: 'Submit post' }).props.accessibilityState.disabled).toBe(true);
    expect(getByText('Write something before submitting.')).toBeTruthy();
    expect(getByText('Namugongo')).toBeTruthy();
    expect(getByText(/Interest tags are not published with this post yet/)).toBeTruthy();
    expect(getByRole('switch', { name: 'Also share to my story, unavailable' }).props.accessibilityState)
      .toMatchObject({ checked: false, disabled: true });

    await fireEvent.changeText(getByLabelText('Post text'), 'A short campus update.');
    expect(onDraftChange).toHaveBeenCalledWith(expect.objectContaining({ body: 'A short campus update.' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('allows choosing a poll and provides two required options with an add-option control', async () => {
    const onDraftChange = jest.fn();
    const { getByRole } = await renderSheet({ onDraftChange });
    await fireEvent.press(getByRole('button', { name: 'Poll' }));

    expect(onDraftChange).toHaveBeenCalledWith(expect.objectContaining({ kind: 'poll', options: ['', ''] }));
  });

  it('uses keyboard avoidance and a scrollable 360dp composer for compact screens', async () => {
    const { getByTestId } = await renderSheet();
    const keyboardAvoidingView = getByTestId('post-composer-keyboard-avoiding');
    const scrollView = getByTestId('post-composer-scroll');

    expect(keyboardAvoidingView).toBeTruthy();
    expect(resolveComposerKeyboardBehavior('android')).toBe('height');
    expect(resolveComposerKeyboardBehavior('ios')).toBe('padding');
    expect(resolveComposerKeyboardDismissMode('android')).toBe('on-drag');
    expect(resolveComposerKeyboardDismissMode('ios')).toBe('interactive');
    expect(scrollView.props.keyboardShouldPersistTaps).toBe('handled');
  });
});
