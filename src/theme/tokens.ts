/**
 * Design tokens for Rabbani Activities.
 *
 * These are the single source of truth for colour, spacing, radii, elevation and
 * motion. Nothing in the UI layer should hard-code a hex value or a magic number —
 * import from here (or, for colours, read the active scheme from `useTheme()`).
 *
 * Values are transcribed from the approved design:
 *   8px spacing rhythm · 12/16/22/28px radii · three-step elevation · one accent.
 */

export const palette = {
  maroon: '#6E1F2F',
  maroonDark: '#4A1420',
  maroonPressed: '#5D1A28',
  gold: '#C6A15B',
  goldLight: '#E3CF9A',
  goldDeep: '#8A6A24',
  goldMuted: '#B99A5E',
  ivory: '#FCFAF5',
  surfaceLight: '#FFFDF8',
  beige: '#F3EEE4',
  ink: '#262626',
  inkSoft: '#3D3A36',
  inkMuted: '#77716A',
  inkFaint: '#9A8F86',

  nightBg: '#191311',
  nightSurface: '#1F1815',
  nightSurfaceAlt: '#221A18',
  nightHeaderFrom: '#3D1119',
  nightHeaderTo: '#241012',
  nightInk: '#F0EBE2',
  nightInkSoft: '#E6DFD3',
  nightInkMuted: '#9C948A',
  nightInkFaint: '#7E766D',

  success: '#3F7A54',
  danger: '#9B2C2C',
  white: '#FFFFFF',
  black: '#000000',
} as const;

/** Semantic colour roles. Both schemes expose an identical shape. */
export type ColorScheme = {
  /** Screen background. */
  background: string;
  /** Raised card / row background. */
  surface: string;
  /** Recessed fill: search fields, segmented controls, chips. */
  surfaceAlt: string;
  /** Background behind a modal / sheet. */
  scrim: string;

  primary: string;
  primaryPressed: string;
  onPrimary: string;
  primarySoft: string;

  accent: string;
  accentSoft: string;
  onAccent: string;
  accentInk: string;

  text: string;
  textSoft: string;
  textMuted: string;
  textFaint: string;
  textInverse: string;

  border: string;
  borderStrong: string;
  divider: string;

  headerFrom: string;
  headerTo: string;
  headerInk: string;
  headerInkMuted: string;

  tabActive: string;
  tabInactive: string;

  success: string;
  danger: string;
  skeleton: string;
  /** Status-bar / navigation-bar content colour hint. */
  statusBarStyle: 'light' | 'dark';
};

export const lightScheme: ColorScheme = {
  background: palette.ivory,
  surface: palette.surfaceLight,
  surfaceAlt: palette.beige,
  scrim: 'rgba(26,18,16,0.45)',

  primary: palette.maroon,
  primaryPressed: palette.maroonDark,
  onPrimary: palette.ivory,
  primarySoft: 'rgba(110,31,47,0.08)',

  accent: palette.gold,
  accentSoft: 'rgba(198,161,91,0.20)',
  onAccent: '#3A2A05',
  accentInk: palette.goldDeep,

  text: palette.ink,
  textSoft: palette.inkSoft,
  textMuted: palette.inkMuted,
  textFaint: palette.inkFaint,
  textInverse: palette.ivory,

  border: 'rgba(74,20,32,0.10)',
  borderStrong: 'rgba(74,20,32,0.18)',
  divider: 'rgba(74,20,32,0.07)',

  headerFrom: palette.maroon,
  headerTo: palette.maroonDark,
  headerInk: palette.ivory,
  headerInkMuted: 'rgba(243,238,228,0.75)',

  tabActive: palette.maroon,
  tabInactive: palette.inkFaint,

  success: palette.success,
  danger: palette.danger,
  skeleton: 'rgba(74,20,32,0.10)',
  statusBarStyle: 'dark',
};

export const darkScheme: ColorScheme = {
  background: palette.nightBg,
  surface: palette.nightSurface,
  surfaceAlt: palette.nightSurfaceAlt,
  scrim: 'rgba(0,0,0,0.6)',

  primary: palette.maroon,
  primaryPressed: '#4D1622',
  onPrimary: palette.nightInk,
  primarySoft: 'rgba(110,31,47,0.28)',

  accent: palette.goldMuted,
  accentSoft: 'rgba(185,154,94,0.14)',
  onAccent: '#241012',
  accentInk: palette.goldMuted,

  text: palette.nightInk,
  textSoft: palette.nightInkSoft,
  textMuted: palette.nightInkMuted,
  textFaint: palette.nightInkFaint,
  textInverse: palette.ink,

  border: 'rgba(227,207,154,0.14)',
  borderStrong: 'rgba(185,154,94,0.30)',
  divider: 'rgba(227,207,154,0.10)',

  headerFrom: palette.nightHeaderFrom,
  headerTo: palette.nightHeaderTo,
  headerInk: palette.nightInk,
  headerInkMuted: 'rgba(240,235,226,0.72)',

  tabActive: palette.goldMuted,
  tabInactive: palette.nightInkFaint,

  success: '#5B9E72',
  danger: '#D08A8A',
  skeleton: 'rgba(227,207,154,0.10)',
  statusBarStyle: 'light',
};

/** 8px rhythm, with the half-steps the design actually uses. */
export const spacing = {
  none: 0,
  xxs: 4,
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 44,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 22,
  xxl: 28,
  card: 22,
  sheet: 26,
  pill: 999,
} as const;

/** Cross-platform elevation. Three steps, exactly as the design system sheet defines. */
export const elevation = {
  none: {},
  sm: {
    shadowColor: '#2E2B25',
    shadowOpacity: 0.14,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  md: {
    shadowColor: '#2E2B25',
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  lg: {
    shadowColor: '#2E2B25',
    shadowOpacity: 0.22,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
} as const;

export const hitSlop = { top: 8, bottom: 8, left: 8, right: 8 } as const;

/** Minimum interactive target, per both Apple HIG and Material accessibility guidance. */
export const MIN_TOUCH_TARGET = 44;

export const motion = {
  fast: 160,
  base: 220,
  slow: 320,
  screen: 280,
} as const;

export type Spacing = keyof typeof spacing;
export type Radius = keyof typeof radii;
export type Elevation = keyof typeof elevation;
