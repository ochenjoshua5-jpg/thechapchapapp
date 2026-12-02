import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { BackendModeBanner } from '@/src/components/BackendModeBanner';
import { CampusPill } from '@/src/components/CampusPill';
import { EmptyState } from '@/src/components/EmptyState';
import { InterestChip } from '@/src/components/InterestChip';
import { OfflineBanner } from '@/src/components/OfflineBanner';
import { Skeleton } from '@/src/components/Skeleton';
import { Toast } from '@/src/components/Toast';

describe('presentational components', () => {
  it('shows a compact demo indicator only for demo mode', async () => {
    const demo = await render(<BackendModeBanner mode="demo" />);
    expect(demo.getByLabelText('Demo mode, sample content')).toBeTruthy();
    await demo.unmount();
    for (const mode of ['supabase', 'local-supabase', 'unavailable'] as const) {
      const screen = await render(<BackendModeBanner mode={mode} />);
      expect(screen.queryByLabelText('Demo mode, sample content')).toBeNull();
      await screen.unmount();
    }
  });

  it('renders a campus identifier without implying campus-specific color', async () => {
    const { getByText } = await render(<CampusPill label="Campus" />);
    expect(getByText('Campus')).toBeTruthy();
  });

  it('exposes an interest chip as a selectable checkbox', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <InterestChip label="Reading" onPress={onPress} selected />,
    );
    const chip = getByRole('checkbox', { name: 'Reading' });

    expect(chip.props.accessibilityState).toMatchObject({ checked: true });
    await fireEvent.press(chip);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('shows a visible focus ring for keyboard focus', async () => {
    const { getByRole } = await render(
      <InterestChip label="Art" onPress={() => undefined} selected={false} />,
    );
    const chip = getByRole('checkbox', { name: 'Art' });

    await fireEvent(chip, 'focus');
    expect(StyleSheet.flatten(chip.props.style)).toMatchObject({
      borderColor: '#151329',
      borderWidth: 2.5,
    });
  });

  it('prevents a disabled interest chip from being selected', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <InterestChip disabled label="Disabled option" onPress={onPress} selected={false} />,
    );
    const chip = getByRole('checkbox', { name: 'Disabled option' });

    expect(chip.props.accessibilityState).toMatchObject({ disabled: true, checked: false });
    await fireEvent.press(chip);
    expect(onPress).not.toHaveBeenCalled();
  });

  it('renders a toast as a presentational accessibility alert', async () => {
    const { getByRole } = await render(<Toast message="Saved for later." />);
    expect(getByRole('alert', { name: 'Saved for later.' })).toBeTruthy();
  });

  it('announces a static skeleton as loading content', async () => {
    const { getByRole } = await render(<Skeleton />);
    expect(getByRole('progressbar', { name: 'Loading content' })).toBeTruthy();
  });

  it('only shows the offline banner when the caller says the app is offline', async () => {
    const hidden = await render(<OfflineBanner isOffline={false} />);
    expect(hidden.queryByRole('alert')).toBeNull();
    await hidden.unmount();

    const { getByRole } = await render(<OfflineBanner isOffline message="Offline mode" />);
    expect(getByRole('alert', { name: 'Offline mode' })).toBeTruthy();
  });

  it('supports an explicit empty-state action', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <EmptyState
        action={{ label: 'Try again', onPress }}
        message="Nothing is available yet."
        title="No items"
      />,
    );

    await fireEvent.press(getByRole('button', { name: 'Try again' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});
