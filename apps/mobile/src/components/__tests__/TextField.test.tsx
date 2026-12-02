import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { TextField } from '@/src/components/TextField';
import { designTokens } from '@/src/theme/tokens';

describe('TextField', () => {
  it('exposes its label, error message, and disabled state', async () => {
    const { getByLabelText, getByRole, getByText } = await render(
      <TextField disabled error="Please check this value." label="Campus name" />,
    );
    const input = getByLabelText('Campus name');

    expect(getByText('Please check this value.')).toBeTruthy();
    expect(input.props.accessibilityState).toMatchObject({ disabled: true });
    expect(getByRole('alert')).toBeTruthy();
  });

  it('shows the documented focus border and forwards focus/change events', async () => {
    const onFocus = jest.fn();
    const onChangeText = jest.fn();
    const { getByLabelText } = await render(
      <TextField label="Search" onChangeText={onChangeText} onFocus={onFocus} />,
    );
    const input = getByLabelText('Search');

    await fireEvent(input, 'focus');
    await fireEvent.changeText(input, 'books');

    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onChangeText).toHaveBeenCalledWith('books');
    expect(StyleSheet.flatten(input.props.style)).toMatchObject({ borderColor: designTokens.colors.primary });
  });
});
