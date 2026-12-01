/**
 * ChapChap's typed starter tokens. Values in `verified` are legible in the
 * supplied design references. Keep unresolved choices under `provisional`
 * until PRD v3 or a source token file confirms them.
 */
export const designTokens = {
  // Named font families are design targets only. Native system fonts remain in use
  // until licensed font assets are bundled and their loading behavior is tested.
  typography: {
    displayFamilyTarget: 'Manrope',
    uiFamilyTarget: 'Inter',
    size: { caption: 12, body: 16, title: 20, display: 28 },
  },
  spacing: { none: 0, xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radius: { control: 12, pill: 999 },
  verified: {
    colors: {
      primary: '#7957FF',
      navigationInactive: '#9494A3',
      inputDefault: '#EAE5FF',
      disabled: '#F5F5FA',
      error: '#FF7185',
      divider: '#F2F1F7',
      toastBackground: 'rgba(21, 19, 41, 0.9)',
      white: '#FFFFFF',
    },
    dimensions: {
      tabBarHeight: 64,
      minimumTouchTarget: 48,
      iconSize: 24,
      safeAreaBottomPadding: 12,
      primaryButtonHeight: 52,
      controlHeight: 48,
      textFieldHeight: 52,
      searchFieldHeight: 48,
      pillRadius: 999,
    },
  },
  provisional: {
    colors: {
      canvas: '#FFFFFF',
      foreground: '#151329',
      mutedForeground: '#716F7B',
      border: '#E3E0E9',
      focusOutline: '#151329',
      authCanvas: '#130D21',
      authSurface: '#211A35',
      authSurfaceRaised: '#2B2440',
      authForeground: '#F8F7FF',
      authMuted: '#BDB8CE',
      accentTeal: '#2CE4CE',
      accentCoral: '#FF889B',
    },
    dimensions: {
      screenInset: 20,
      controlRadius: 12,
      contentGap: 16,
    },
  },
} as const;

export type DesignTokens = typeof designTokens;
export type VerifiedColorToken = keyof DesignTokens['verified']['colors'];
export type ProvisionalColorToken = keyof DesignTokens['provisional']['colors'];
