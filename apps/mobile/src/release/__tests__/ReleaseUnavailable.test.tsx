import { render } from '@testing-library/react-native';

import { ReleaseUnavailable } from '@/src/release/ReleaseUnavailable';

describe('blocked release foundation', () => {
  it.each([
    ['missing', undefined, undefined, undefined],
    ['preview override', 'demo', 'true', undefined],
    ['public key', 'hosted', undefined, 'sb_publishable_test'],
    ['secret key', 'hosted', undefined, 'sb_secret_test'],
    ['unsupported mode', 'unexpected', 'true', 'invalid'],
  ])('offers no access with %s configuration', async (_label, mode, preview, key) => {
    const before = {
      mode: process.env.EXPO_PUBLIC_BACKEND_MODE,
      preview: process.env.EXPO_PUBLIC_ALLOW_PREVIEW_DEMO,
      key: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    };
    if (mode === undefined) delete process.env.EXPO_PUBLIC_BACKEND_MODE;
    else process.env.EXPO_PUBLIC_BACKEND_MODE = mode;
    if (preview === undefined) delete process.env.EXPO_PUBLIC_ALLOW_PREVIEW_DEMO;
    else process.env.EXPO_PUBLIC_ALLOW_PREVIEW_DEMO = preview;
    if (key === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = key;
    try {
      const screen = await render(<ReleaseUnavailable />);
      expect(screen.getByText('ChapChap is not available yet')).toBeTruthy();
      expect(screen.getByText(/No sign-in or feed is available/)).toBeTruthy();
      expect(screen.queryAllByRole('button')).toHaveLength(0);
      expect(screen.queryByText(/demo account/i)).toBeNull();
    } finally {
      if (before.mode === undefined) delete process.env.EXPO_PUBLIC_BACKEND_MODE;
      else process.env.EXPO_PUBLIC_BACKEND_MODE = before.mode;
      if (before.preview === undefined) delete process.env.EXPO_PUBLIC_ALLOW_PREVIEW_DEMO;
      else process.env.EXPO_PUBLIC_ALLOW_PREVIEW_DEMO = before.preview;
      if (before.key === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
      else process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = before.key;
    }
  });
});
