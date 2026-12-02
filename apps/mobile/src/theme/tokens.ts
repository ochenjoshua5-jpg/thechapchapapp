/**
 * Shared design tokens for surfaces, typography, controls, and motion.
 * Spacing follows a 4 dp rhythm; semantic states and visual assets live here
 * so screen-level styles stay consistent and reduced-motion friendly.
 */
const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  xxxxl: 40,
  xxxxxl: 48,
} as const;

const radii = {
  small: 8,
  control: 12,
  card: 16,
  large: 24,
  pill: 999,
} as const;

const colors = {
  // Brand and neutral foundation.
  primary: '#7957FF',
  primaryHover: '#6B4FE5',
  primaryPressed: '#6144D8',
  primaryStrong: '#7049D8',
  primaryDeep: '#5635B5',
  primaryInk: '#4F398E',
  primarySoft: '#F1EDFF',
  primaryTint: '#EEE8FF',
  primaryMuted: '#EAE5FF',
  primaryWash: '#F8F6FD',
  primaryBorder: '#D9CEFF',
  onPrimary: '#FFFFFF',
  white: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceSubtle: '#F8F7FC',
  surfaceMuted: '#F2F0F6',
  surfaceAlt: '#FBFAFD',
  foreground: '#211D2A',
  foregroundStrong: '#151329',
  muted: '#716F7B',
  mutedStrong: '#595463',
  border: '#E4DFEB',
  borderSubtle: '#ECE9F1',
  borderStrong: '#CEC8D7',
  focus: '#5D43D2',
  disabledSurface: '#F1F0F5',
  disabledForeground: '#898491',

  // Semantic feedback colors and readable foregrounds.
  danger: '#B63252',
  dangerStrong: '#842A3C',
  dangerText: '#8D2941',
  onDanger: '#FFFFFF',
  dangerSurface: '#FFF0F2',
  dangerSurfaceMuted: '#FCECF1',
  dangerBorder: '#F2CDD4',
  success: '#226B55',
  successStrong: '#287A65',
  successSurface: '#EAF5F0',
  successBorder: '#BDE2CF',
  warning: '#7A5915',
  warningStrong: '#8A6A1C',
  warningAccent: '#A85A1B',
  warningSurface: '#FFF8E8',
  warningBorder: '#E6C66A',
  info: '#326D89',
  infoSurface: '#EAF5FA',
  infoBorder: '#D3EAF3',

  // Auth surfaces and small decorative accents.
  authCanvas: '#130D21',
  authSurface: '#211A35',
  authSurfaceRaised: '#2B2440',
  authBorder: '#41365D',
  authForeground: '#F8F7FF',
  authMuted: '#BDB8CE',
  authTextSoft: '#E3DDF2',
  accentLavender: '#B578FF',
  accentLavenderSoft: '#C7B7FF',
  accentTeal: '#2CE4CE',
  accentCoral: '#FF889B',

  // Translucent layers and depth.
  scrim: 'rgba(21, 19, 41, 0.48)',
  shadow: '#271C4C',
  shadowTint: 'rgba(21, 19, 41, 0.07)',
  glassSurface: 'rgba(255, 255, 255, 0.78)',
  glassHighlight: 'rgba(255, 255, 255, 0.44)',
  glassBorder: 'rgba(255, 255, 255, 0.72)',
  glassMuted: 'rgba(255, 255, 255, 0.28)',
  authGlass: 'rgba(255, 255, 255, 0.11)',
  primaryGlow: 'rgba(121, 87, 255, 0.18)',
  tealGlow: 'rgba(44, 228, 206, 0.09)',

  // Toast and skeleton surfaces.
  toastBackground: '#FFFFFF',
  toastForeground: '#211D2A',
  toastBorder: '#E8E4EE',
  skeletonBase: '#EEEAF4',
  skeletonHighlight: '#FFFFFF',

  // Soft fallback fills for bundled campus illustrations.
  artwork: {
    heroFallback: '#DED6FF',
    studyFallback: '#E8DEFF',
    sportFallback: '#DCEFE0',
    gardenFallback: '#E5F3E6',
    genericFallback: '#E9E3FF',
  },
} as const;

const motion = {
  duration: {
    fast: 100,
    standard: 200,
    slow: 300,
    shimmer: 1200,
  },
  easing: {
    standard: [0.2, 0, 0, 1] as const,
    linear: [0, 0, 1, 1] as const,
  },
} as const;

const community = {
  interests: {
    reading: { surface: '#F1EEFF', accent: '#6745D7', iconSurface: '#E0D8FF' },
    music: { surface: '#E8F7F1', accent: '#187968', iconSurface: '#CDEEE2' },
    football: { surface: '#FFF3E5', accent: '#A85A1B', iconSurface: '#FFE3C5' },
    art: { surface: '#FCECF1', accent: '#A43E62', iconSurface: '#F7D8E2' },
    coding: { surface: '#EAF0FF', accent: '#3A5DAF', iconSurface: '#D7E2FF' },
    environment: { surface: '#EAF6E8', accent: '#34714B', iconSurface: '#D4ECD3' },
    'study-skills': { surface: '#EAF5FA', accent: '#326D89', iconSurface: '#D3EAF3' },
    'board-games': { surface: '#FFF7E1', accent: '#8A6A1C', iconSurface: '#F7E8B7' },
  },
  campuses: {
    bweyogerere: { background: '#EAE5FF', foreground: '#6748E8' },
    namugongo: { background: '#FCE8EE', foreground: '#B84366' },
    lugazi: { background: '#DDF8F2', foreground: '#087F74' },
  },
} as const;

const dimensions = {
  tabBarHeight: 64,
  minimumTouchTarget: 48,
  iconSize: 24,
  iconButtonSize: 48,
  closeButtonSize: 48,
  safeAreaBottomPadding: 12,
  primaryButtonHeight: 52,
  controlHeight: 48,
  textFieldHeight: 52,
  searchFieldHeight: 48,
  screenInset: 20,
  contentGap: spacing.lg,
  controlPaddingHorizontal: 14,
  controlPaddingVertical: 10,
  skeletonHeight: 16,
  shimmerWidth: 112,
  shimmerTravel: 360,
  emptyIllustrationSize: 64,
  emptyIllustrationIconSize: 28,
  loadingIndicatorSmall: 20,
  loadingIndicatorLarge: 36,
  loadingIndicatorBorderWidth: 2,
  emptyMessageLineHeight: 22,
  emptyTitleLineHeight: 28,
} as const;

export const designTokens = {
  colors,
  community,
  dimensions,
  spacing,
  radii,
  radius: { control: radii.control, pill: radii.pill },
  typography: {
    displayFamilyTarget: 'Manrope',
    uiFamilyTarget: 'Inter',
    size: { caption: 12, body: 16, title: 20, display: 28 },
    button: 16,
    body: 16,
    bodyLineHeight: 22,
    screenTitle: 22,
    screenTitleLineHeight: 28,
    sectionTitle: 20,
    pill: 13,
  },
  motion,
  elevation: {
    subtle: 1,
    card: 2,
    toast: 3,
    offsetSmall: { width: 0, height: 2 },
    offsetMedium: { width: 0, height: 4 },
    offsetLarge: { width: 0, height: 6 },
    shadowOpacitySubtle: 0.05,
    shadowOpacitySoft: 0.08,
    shadowOpacityRaised: 0.16,
    shadowRadiusSmall: 5,
    shadowRadiusMedium: 9,
    shadowRadiusCard: 12,
    shadowRadiusLarge: 16,
  },
  state: {
    pressedOpacity: 0.86,
    focusRingWidth: 2,
    shimmerOpacity: 0.42,
    shadowOpacity: 0.08,
  },
  verified: {
    colors: {
      primary: colors.primary,
      navigationInactive: colors.muted,
      inputDefault: colors.primarySoft,
      disabled: colors.disabledSurface,
      error: '#FF7185',
      divider: colors.border,
      toastBackground: colors.toastBackground,
      white: colors.surface,
      surface: colors.surface,
      surfaceSubtle: colors.surfaceSubtle,
      foreground: colors.foreground,
      muted: colors.muted,
      border: colors.border,
      focus: colors.focus,
    },
    dimensions: {
      tabBarHeight: dimensions.tabBarHeight,
      minimumTouchTarget: dimensions.minimumTouchTarget,
      iconSize: dimensions.iconSize,
      safeAreaBottomPadding: dimensions.safeAreaBottomPadding,
      primaryButtonHeight: dimensions.primaryButtonHeight,
      controlHeight: dimensions.controlHeight,
      textFieldHeight: dimensions.textFieldHeight,
      searchFieldHeight: dimensions.searchFieldHeight,
      pillRadius: radii.pill,
    },
  },
  provisional: {
    colors: {
      canvas: colors.surface,
      foreground: colors.foreground,
      mutedForeground: colors.muted,
      border: colors.border,
      focusOutline: colors.focus,
      authCanvas: colors.authCanvas,
      authSurface: colors.authSurface,
      authSurfaceRaised: colors.authSurfaceRaised,
      authForeground: colors.authForeground,
      authMuted: colors.authMuted,
      accentTeal: colors.accentTeal,
      accentCoral: colors.accentCoral,
    },
    dimensions: {
      screenInset: dimensions.screenInset,
      controlRadius: radii.control,
      contentGap: dimensions.contentGap,
    },
  },
} as const;

export type DesignTokens = typeof designTokens;
export type VerifiedColorToken = keyof DesignTokens['verified']['colors'];
export type ProvisionalColorToken = keyof DesignTokens['provisional']['colors'];
