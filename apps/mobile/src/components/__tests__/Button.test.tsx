import { fireEvent, render } from '@testing-library/react-native';

import { Button } from '@/src/components/Button';

describe('Button', () => {
  it('calls onPress when enabled', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(<Button onPress={onPress}>Continue</Button>);

    await fireEvent.press(getByRole('button', { name: 'Continue' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('exposes a disabled state and does not press when disabled', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <Button disabled onPress={onPress}>
        Continue
      </Button>,
    );
    const button = getByRole('button', { name: 'Continue' });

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
