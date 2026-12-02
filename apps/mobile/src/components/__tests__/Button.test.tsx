import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Button } from '@/src/components/Button';
import { designTokens } from '@/src/theme/tokens';

describe('Button', () => {
  it('calls onPress when enabled', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(<Button onPress={onPress}>Continue</Button>);

    await fireEvent.press(getByRole('button', { name: 'Continue' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('infers an accessible label from its text and meets the 48dp target', async () => {
    const { getByRole } = await render(<Button onPress={() => undefined}>Continue</Button>);
    const button = getByRole('button', { name: 'Continue' });

    expect(button.props.accessibilityLabel).toBe('Continue');
    const buttonStyle = StyleSheet.flatten(button.props.style);
    expect(buttonStyle.minHeight).toBeGreaterThanOrEqual(designTokens.dimensions.minimumTouchTarget);
  });

  it('exposes a disabled state and does not press when disabled', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <Button disabled onPress={onPress}>
        Continue
      </Button>,
    );
    const button = getByRole('button', { name: 'Continue' });

    expect(button.props.accessibilityLabel).toBe('Continue');
    expect(button.props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('announces loading and suppresses repeated presses', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <Button accessibilityLabel="Saving changes" loading onPress={onPress}>
        Save
      </Button>,
    );
    const button = getByRole('button', { name: 'Saving changes' });

    expect(button.props.accessibilityState).toMatchObject({ disabled: true, busy: true });
    await fireEvent.press(button);
    expect(onPress).not.toHaveBeenCalled();
  });
});
