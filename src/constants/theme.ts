export const Colors = {
  // Brand Terracotta Palette
  terracotta: '#c2410c',
  terracottaLight: '#ea580c',
  terracottaVivid: '#f97316',
  terracottaDark: '#9a3412',
  terracottaSoft: '#fff7ed',
  terracottaGlow: 'rgba(194, 65, 12, 0.16)',

  // Warm Honey Accents
  honey: '#d97706',
  honeyLight: '#f59e0b',
  honeySoft: '#fefbeb',
  honeyBorder: '#fde68a',

  // Sand Background Scale
  sand25: '#fdfcf9',
  sand50: '#fbf7f2',
  sand100: '#f5efe6',
  sand200: '#eae1d3',
  sand300: '#dacbba',

  // Surfaces & Ink
  paper: '#ffffff',
  ink900: '#1c1917',
  ink800: '#292524',
  ink600: '#57534e',
  ink500: '#78716c',
  ink400: '#a8a29e',
  ink200: '#e7e5e4',

  // Borders
  borderLight: '#f1e9df',
  borderSubtle: '#e6dcce',
  borderFocus: '#c2410c',

  // Clinical Status
  emerald: '#059669',
  emeraldSoft: '#ecfdf5',
  emeraldBorder: '#a7f3d0',

  alert: '#dc2626',
  alertSoft: '#fef2f2',
  alertBorder: '#fecaca',

  blue: '#2563eb',
  blueSoft: '#eff6ff',

  // Compatibility themes
  light: {
    text: '#1c1917',
    background: '#f7f3ed',
    backgroundElement: '#fbf7f2',
    backgroundSelected: '#fff7ed',
    textSecondary: '#57534e',
    primary: '#c2410c',
    primaryLight: '#fff7ed',
    tint: '#c2410c',
    border: '#f1e9df',
  },
  dark: {
    text: '#ffffff',
    background: '#1c1917',
    backgroundElement: '#292524',
    backgroundSelected: '#44403c',
    textSecondary: '#a8a29e',
    primary: '#f97316',
    primaryLight: '#7c2d12',
    tint: '#f97316',
    border: '#44403c',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light;

export const Fonts = {
  sans: 'Figtree_400Regular',
  sansMedium: 'Figtree_500Medium',
  sansSemiBold: 'Figtree_600SemiBold',
  sansBold: 'Figtree_700Bold',
  display: 'PlusJakartaSans_600SemiBold',
  displayBold: 'PlusJakartaSans_700Bold',
  serif: 'Fraunces_600SemiBold',
  serifBold: 'Fraunces_700Bold',
  mono: 'monospace',
};

export const Radii = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
  full: 9999,
};

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 12,
  four: 16,
  five: 20,
  six: 24,
  seven: 32,
  eight: 40,
} as const;

export const MaxContentWidth = 820;
export const BottomTabInset = 60;

export const Shadows = {
  subtle: {
    shadowColor: '#1c1917',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 2,
  },
  card: {
    shadowColor: '#1c1917',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  hover: {
    shadowColor: '#c2410c',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
  modal: {
    shadowColor: '#1c1917',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 10,
  },
};
