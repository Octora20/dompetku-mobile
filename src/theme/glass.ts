import { Platform, ViewStyle } from 'react-native';
import type { BlurTint } from 'expo-blur';

export type ThemeMode = 'dark' | 'light';

export const appFonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  black: 'Inter_900Black',
} as const;

export const radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export interface ThemeColors {
  bg: string;
  bgSecondary: string;
  surface: string;
  surfaceElevated: string;
  surfaceStrong: string;
  surfaceSubtle: string;
  surfacePressed: string;
  border: string;
  borderStrong: string;
  divider: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  textInverse: string;
  placeholder: string;

  // Semantic & Accents
  primary: string;
  primaryText: string;
  primarySoft: string;

  income: string;
  incomeSoft: string;
  incomeText: string;

  expense: string;
  expenseSoft: string;
  expenseText: string;

  danger: string;
  dangerSoft: string;
  dangerText: string;

  warning: string;
  warningSoft: string;
  warningText: string;

  orange: string;
  orangeSoft: string;
  purple: string;
  purpleSoft: string;
  cyan: string;
  cyanSoft: string;

  // Floating Navigation & Modal
  navBg: string;
  navBorder: string;
  navActivePill: string;
  navActiveText: string;
  navInactiveText: string;
  fabBg: string;
  fabBorder: string;
  fabIcon: string;
  modalBackdrop: string;
  shadowColor: string;
}

export interface AppTheme {
  mode: ThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  blurTint: BlurTint;
  blurIntensity: number;
  navBlurIntensity: number;
  statusBarStyle: 'light' | 'dark';
  cardShadow: ViewStyle;
}

export const darkTheme: AppTheme = {
  mode: 'dark',
  isDark: true,
  blurTint: 'systemUltraThinMaterialDark',
  blurIntensity: 50,
  navBlurIntensity: 55,
  statusBarStyle: 'light',
  cardShadow: {
    boxShadow: '0px 10px 28px rgba(0, 0, 0, 0.45)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 20,
  },
  colors: {
    bg: '#000000',
    bgSecondary: '#0A0B0E',
    surface: 'rgba(255, 255, 255, 0.068)',
    surfaceElevated: 'rgba(255, 255, 255, 0.10)',
    surfaceStrong: 'rgba(18, 19, 24, 0.94)',
    surfaceSubtle: 'rgba(255, 255, 255, 0.045)',
    surfacePressed: 'rgba(255, 255, 255, 0.12)',
    border: 'rgba(255, 255, 255, 0.10)',
    borderStrong: 'rgba(255, 255, 255, 0.18)',
    divider: 'rgba(255, 255, 255, 0.08)',
    text: '#F8FAFC',
    textSecondary: '#9CA3AF',
    textMuted: '#6B7280',
    textInverse: '#050507',
    placeholder: '#6B7280',

    primary: '#3B82F6',
    primaryText: '#FFFFFF',
    primarySoft: 'rgba(59, 130, 246, 0.18)',

    income: '#16C759',
    incomeSoft: 'rgba(22, 199, 89, 0.16)',
    incomeText: '#4ADE80',

    expense: '#0A84FF',
    expenseSoft: 'rgba(10, 132, 255, 0.16)',
    expenseText: '#60A5FA',

    danger: '#F43F5E',
    dangerSoft: 'rgba(244, 63, 94, 0.16)',
    dangerText: '#FB7185',

    warning: '#F59E0B',
    warningSoft: 'rgba(245, 158, 11, 0.16)',
    warningText: '#FBBF24',

    orange: '#FF7A2F',
    orangeSoft: 'rgba(255, 122, 47, 0.18)',
    purple: '#8B5CF6',
    purpleSoft: 'rgba(139, 92, 246, 0.18)',
    cyan: '#06B6D4',
    cyanSoft: 'rgba(6, 182, 212, 0.18)',

    navBg: 'rgba(20, 21, 26, 0.36)',
    navBorder: 'rgba(255, 255, 255, 0.16)',
    navActivePill: 'rgba(255, 255, 255, 0.14)',
    navActiveText: '#FFFFFF',
    navInactiveText: 'rgba(255, 255, 255, 0.84)',
    fabBg: 'rgba(28, 29, 35, 0.42)',
    fabBorder: 'rgba(255, 255, 255, 0.18)',
    fabIcon: '#FFFFFF',
    modalBackdrop: 'rgba(0, 0, 0, 0.72)',
    shadowColor: '#000000',
  },
};

export const lightTheme: AppTheme = {
  mode: 'light',
  isDark: false,
  blurTint: 'systemUltraThinMaterialLight',
  blurIntensity: 50,
  navBlurIntensity: 55,
  statusBarStyle: 'dark',
  cardShadow: {
    boxShadow: '0px 8px 24px rgba(15, 23, 42, 0.11)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.11,
    shadowRadius: 20,
  },
  colors: {
    bg: '#EEF2F8',
    bgSecondary: '#E3EAF4',
    surface: 'rgba(255, 255, 255, 0.74)',
    surfaceElevated: 'rgba(255, 255, 255, 0.86)',
    surfaceStrong: 'rgba(255, 255, 255, 0.94)',
    surfaceSubtle: 'rgba(15, 23, 42, 0.04)',
    surfacePressed: 'rgba(255, 255, 255, 0.88)',
    border: 'rgba(255, 255, 255, 0.92)',
    borderStrong: 'rgba(15, 23, 42, 0.12)',
    divider: 'rgba(15, 23, 42, 0.07)',
    text: '#0F172A',
    textSecondary: '#475569',
    textMuted: '#64748B',
    textInverse: '#FFFFFF',
    placeholder: '#94A3B8',

    primary: '#2563EB',
    primaryText: '#FFFFFF',
    primarySoft: 'rgba(37, 99, 235, 0.12)',

    income: '#10B981',
    incomeSoft: 'rgba(16, 185, 129, 0.14)',
    incomeText: '#059669',

    expense: '#0284C7',
    expenseSoft: 'rgba(2, 132, 199, 0.14)',
    expenseText: '#0369A1',

    danger: '#E11D48',
    dangerSoft: 'rgba(225, 29, 72, 0.11)',
    dangerText: '#BE123C',

    warning: '#D97706',
    warningSoft: 'rgba(217, 119, 6, 0.13)',
    warningText: '#B45309',

    orange: '#EA580C',
    orangeSoft: 'rgba(234, 88, 12, 0.13)',
    purple: '#7C3AED',
    purpleSoft: 'rgba(124, 58, 237, 0.13)',
    cyan: '#0891B2',
    cyanSoft: 'rgba(8, 145, 178, 0.13)',

    navBg: 'rgba(255, 255, 255, 0.30)',
    navBorder: 'rgba(255, 255, 255, 0.92)',
    navActivePill: 'rgba(37, 99, 235, 0.11)',
    navActiveText: '#0F172A',
    navInactiveText: '#475569',
    fabBg: 'rgba(255, 255, 255, 0.36)',
    fabBorder: 'rgba(255, 255, 255, 0.95)',
    fabIcon: '#0F172A',
    modalBackdrop: 'rgba(15, 23, 42, 0.36)',
    shadowColor: '#0F172A',
  },
};
