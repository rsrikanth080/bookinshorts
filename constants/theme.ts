// Design System: "The Editorial Minimalist"
// Based on the Lumen Narrative design spec

export const Colors = {
  // Primary brand
  primary: '#004d64',
  primaryContainer: '#006684',
  onPrimary: '#ffffff',
  onPrimaryContainer: '#a2e1ff',
  primaryFixed: '#bee9ff',
  primaryFixedDim: '#87d0f2',
  inversePrimary: '#87d0f2',
  surfaceTint: '#016684',

  // Secondary
  secondary: '#48626f',
  secondaryContainer: '#cbe7f6',
  onSecondary: '#ffffff',
  onSecondaryContainer: '#4e6875',
  secondaryFixed: '#cbe7f6',
  secondaryFixedDim: '#afcbd9',
  onSecondaryFixed: '#021e29',
  onSecondaryFixedVariant: '#314a56',

  // Tertiary
  tertiary: '#6b3a00',
  tertiaryContainer: '#885116',
  onTertiary: '#ffffff',
  onTertiaryContainer: '#ffcfa6',
  tertiaryFixed: '#ffdcc0',
  tertiaryFixedDim: '#ffb876',
  onTertiaryFixed: '#2d1600',
  onTertiaryFixedVariant: '#6b3b00',

  // Error
  error: '#ba1a1a',
  errorContainer: '#ffdad6',
  onError: '#ffffff',
  onErrorContainer: '#93000a',

  // Surface hierarchy
  background: '#f8f9fa',
  onBackground: '#191c1d',
  surface: '#f8f9fa',
  surfaceBright: '#f8f9fa',
  surfaceDim: '#d9dadb',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f3f4f5',
  surfaceContainer: '#edeeef',
  surfaceContainerHigh: '#e7e8e9',
  surfaceContainerHighest: '#e1e3e4',
  surfaceVariant: '#e1e3e4',
  onSurface: '#191c1d',
  onSurfaceVariant: '#3f484d',
  inverseSurface: '#2e3132',
  inverseOnSurface: '#f0f1f2',

  // Outline
  outline: '#70787e',
  outlineVariant: '#bfc8cd',
} as const;

export type ThemeColors = typeof Colors;

export const DarkColors = {
  primary: '#87d0f2',
  primaryContainer: '#004d64',
  onPrimary: '#001f2a',
  onPrimaryContainer: '#bee9ff',
  primaryFixed: '#bee9ff',
  primaryFixedDim: '#87d0f2',
  inversePrimary: '#004d64',
  surfaceTint: '#87d0f2',

  secondary: '#afcbd9',
  secondaryContainer: '#314a56',
  onSecondary: '#1a333e',
  onSecondaryContainer: '#cbe7f6',
  secondaryFixed: '#cbe7f6',
  secondaryFixedDim: '#afcbd9',
  onSecondaryFixed: '#021e29',
  onSecondaryFixedVariant: '#314a56',

  tertiary: '#ffb876',
  tertiaryContainer: '#6b3a00',
  onTertiary: '#3c1e00',
  onTertiaryContainer: '#ffdcc0',
  tertiaryFixed: '#ffdcc0',
  tertiaryFixedDim: '#ffb876',
  onTertiaryFixed: '#2d1600',
  onTertiaryFixedVariant: '#6b3b00',

  error: '#ffb4ab',
  errorContainer: '#93000a',
  onError: '#690005',
  onErrorContainer: '#ffdad6',

  background: '#111415',
  onBackground: '#e1e3e4',
  surface: '#111415',
  surfaceBright: '#36393a',
  surfaceDim: '#111415',
  surfaceContainerLowest: '#0b0f10',
  surfaceContainerLow: '#191c1d',
  surfaceContainer: '#1d2021',
  surfaceContainerHigh: '#272a2b',
  surfaceContainerHighest: '#323536',
  surfaceVariant: '#3f484d',
  onSurface: '#e1e3e4',
  onSurfaceVariant: '#bfc8cd',
  inverseSurface: '#e1e3e4',
  inverseOnSurface: '#2e3132',

  outline: '#899296',
  outlineVariant: '#3f484d',
} as const;

export const Typography = {
  displayLg: { fontFamily: 'Manrope_800ExtraBold', fontSize: 32, lineHeight: 40 },
  displayMd: { fontFamily: 'Manrope_700Bold', fontSize: 28, lineHeight: 36 },
  headlineLg: { fontFamily: 'Manrope_800ExtraBold', fontSize: 24, lineHeight: 32 },
  headlineMd: { fontFamily: 'Manrope_700Bold', fontSize: 20, lineHeight: 28 },
  headlineSm: { fontFamily: 'Manrope_700Bold', fontSize: 18, lineHeight: 24 },
  titleLg: { fontFamily: 'Manrope_700Bold', fontSize: 16, lineHeight: 24 },
  titleMd: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20 },
  titleSm: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 16 },
  bodyLg: { fontFamily: 'Inter_400Regular', fontSize: 16, lineHeight: 26 },
  bodyMd: { fontFamily: 'Inter_400Regular', fontSize: 14, lineHeight: 22 },
  bodySm: { fontFamily: 'Inter_400Regular', fontSize: 12, lineHeight: 18 },
  labelLg: { fontFamily: 'Inter_600SemiBold', fontSize: 14, lineHeight: 20 },
  labelMd: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 16 },
  labelSm: { fontFamily: 'Inter_500Medium', fontSize: 11, lineHeight: 16, letterSpacing: 0.5 },
  overline: { fontFamily: 'Manrope_700Bold', fontSize: 11, lineHeight: 16, letterSpacing: 1.5 },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const Shadow = {
  ambient: {
    shadowColor: '#191c1d',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 3,
  },
  card: {
    shadowColor: '#191c1d',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
} as const;
