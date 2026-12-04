import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthLoadingView } from '@/src/components/auth/AuthLoadingView';

describe('auth loading view (splash)', () => {
  it('announces the app as loading and shows the wordmark', async () => {
    const { getByLabelText, getByText } = await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 24, right: 0, bottom: 24, left: 0 },
        }}
      >
        <AuthLoadingView />
      </SafeAreaProvider>,
    );

    expect(getByLabelText('ChapChap is loading.')).toBeTruthy();
    expect(getByText('ChapChap')).toBeTruthy();
  });
});
