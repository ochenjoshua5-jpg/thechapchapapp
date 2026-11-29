import type { ComponentType } from 'react';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ChatsRoute from '../../../app/(tabs)/chats';
import DiscoverRoute from '../../../app/(tabs)/discover';
import HomeRoute from '../../../app/(tabs)/index';
import MukwanosRoute from '../../../app/(tabs)/mukwanos';
import MySpaceRoute from '../../../app/(tabs)/my-space';

type RouteCase = readonly [string, ComponentType];

const routeCases: readonly RouteCase[] = [
  ['Home', HomeRoute],
  ['Discover', DiscoverRoute],
  ['Mukwanos', MukwanosRoute],
  ['Chats', ChatsRoute],
  ['My Space', MySpaceRoute],
];

async function renderRoute(Route: ComponentType) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 360, height: 800 },
        insets: { top: 24, right: 0, bottom: 24, left: 0 },
      }}
    >
      <Route />
    </SafeAreaProvider>,
  );
}

describe('five tab screens', () => {
  it.each(routeCases)('%s uses the shared shell and neutral coming-soon state', async (title, Route) => {
    const { getByRole, getByText } = await renderRoute(Route);

    expect(getByRole('header', { name: title })).toBeTruthy();
    expect(getByRole('header', { name: 'Coming soon' })).toBeTruthy();
    expect(getByText('This space is being prepared.')).toBeTruthy();
  });
});
