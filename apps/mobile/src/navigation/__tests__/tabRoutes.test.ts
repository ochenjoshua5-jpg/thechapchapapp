import { TAB_BACK_BEHAVIOR, TAB_ROUTES } from '@/src/navigation/tabRoutes';

describe('tab route contract', () => {
  it('contains the five agreed, accessible tab labels in order', () => {
    expect(TAB_ROUTES.map(({ label }) => label)).toEqual([
      'Home',
      'Discover',
      'Mukwanos',
      'Chats',
      'My Space',
    ]);
  });

  it('uses five unique Expo Router route names', () => {
    const names = TAB_ROUTES.map(({ name }) => name);
    expect(new Set(names).size).toBe(5);
    expect(names).toEqual(['index', 'discover', 'mukwanos', 'chats', 'my-space']);
  });

  it('returns Android back navigation to the initial Home tab', () => {
    expect(TAB_BACK_BEHAVIOR).toBe('initialRoute');
  });
});
