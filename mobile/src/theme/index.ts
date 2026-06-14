import { DefaultTheme } from 'react-native-paper';

export const colors = {
  primary: '#3B82F6',
  primaryDark: '#2563EB',
  primaryLight: '#60A5FA',
  secondary: '#10B981',
  secondaryDark: '#059669',
  secondaryLight: '#34D399',

  background: '#0A1628',
  surface: '#111D32',
  surfaceLight: '#1A2A44',
  surfaceElevated: '#1E3352',

  text: '#FFFFFF',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',

  emergency: '#EF4444',
  emergencyDark: '#DC2626',
  emergencyLight: '#F87171',

  warning: '#F59E0B',
  warningDark: '#D97706',
  warningLight: '#FBBF24',

  success: '#10B981',
  successDark: '#059669',
  successLight: '#34D399',

  danger: '#EF4444',
  dangerDark: '#DC2626',
  dangerLight: '#F87171',

  info: '#3B82F6',
  infoDark: '#2563EB',
  infoLight: '#60A5FA',

  border: '#1E3352',
  borderLight: '#2A4060',
  divider: '#1A2A44',

  riskLow: '#10B981',
  riskMedium: '#F59E0B',
  riskHigh: '#F97316',
  riskCritical: '#EF4444',

  cardGradientStart: '#111D32',
  cardGradientEnd: '#1A2A44',

  overlay: 'rgba(0, 0, 0, 0.6)',
  shimmer: 'rgba(255, 255, 255, 0.05)',

  sensorAccel: '#8B5CF6',
  sensorGyro: '#06B6D4',
  sensorGPS: '#10B981',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const borderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  round: 999,
};

export const typography = {
  h1: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: colors.text,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 22,
    fontWeight: '600' as const,
    color: colors.text,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 18,
    fontWeight: '600' as const,
    color: colors.text,
  },
  body: {
    fontSize: 14,
    fontWeight: '400' as const,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400' as const,
    color: colors.textMuted,
  },
  label: {
    fontSize: 11,
    fontWeight: '600' as const,
    color: colors.textMuted,
    letterSpacing: 0.5,
    textTransform: 'uppercase' as const,
  },
  button: {
    fontSize: 16,
    fontWeight: '600' as const,
    color: colors.text,
  },
  riskScore: {
    fontSize: 48,
    fontWeight: '700' as const,
    color: colors.text,
  },
  riskLabel: {
    fontSize: 14,
    fontWeight: '500' as const,
    color: colors.textSecondary,
  },
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  button: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  emergency: {
    shadowColor: colors.emergency,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  elevated: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const theme = {
  ...DefaultTheme,
  dark: true,
  roundness: 10,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    accent: colors.secondary,
    background: colors.background,
    surface: colors.surface,
    surfaceVariant: colors.surfaceLight,
    text: colors.text,
    textSecondary: colors.textSecondary,
    error: colors.danger,
    onBackground: colors.text,
    onSurface: colors.text,
    placeholder: colors.textMuted,
    backdrop: colors.overlay,
    elevation: {
      level0: 'transparent',
      level1: colors.surface,
      level2: colors.surfaceLight,
      level3: colors.surfaceElevated,
      level4: colors.border,
      level5: colors.borderLight,
    },
  },
};

export default theme;
