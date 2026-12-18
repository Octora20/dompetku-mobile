import { ViewStyle, TextStyle } from 'react-native';

export const neoFonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  black: 'Inter_900Black',
} as const;

export const neoColors = {
  bg: '#F6F5F0',
  card: '#FFFFFF',
  black: '#000000',
  text: '#0F172A',
  muted: '#64748B',
  borderMuted: '#E2E8F0',
  yellow: '#FFE600',
  yellowSoft: '#FEF9C3',
  amberSoft: '#FFFBEB',
  amberBg: '#FDE68A',
  amberText: '#B45309',
  indigo: '#5452FF',
  indigoBg: '#E0E7FF',
  emerald: '#059669',
  emeraldBg: '#A7F3D0',
  rose: '#E11D48',
  roseBg: '#FECDD3',
  skyBg: '#BAE6FD',
  skyText: '#0369A1',
} as const;

export const neoCardStyle: ViewStyle = {
  backgroundColor: neoColors.card,
  borderRadius: 14,
  borderWidth: 2,
  borderBottomWidth: 5,
  borderRightWidth: 4,
  borderColor: neoColors.black,
};

export const neoBoxStyle: ViewStyle = {
  backgroundColor: neoColors.card,
  borderRadius: 12,
  borderWidth: 2,
  borderBottomWidth: 4,
  borderRightWidth: 3,
  borderColor: neoColors.black,
};

export const neoBtnStyle: ViewStyle = {
  borderRadius: 10,
  borderWidth: 2,
  borderBottomWidth: 4,
  borderRightWidth: 3,
  borderColor: neoColors.black,
  paddingHorizontal: 14,
  paddingVertical: 10,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 6,
};

export const neoInputStyle: ViewStyle & TextStyle = {
  height: 44,
  backgroundColor: neoColors.card,
  borderRadius: 10,
  borderWidth: 2,
  borderBottomWidth: 4,
  borderRightWidth: 3,
  borderColor: neoColors.black,
  paddingHorizontal: 12,
  fontFamily: 'Inter_700Bold',
  fontSize: 13,
  fontWeight: '700',
  color: neoColors.black,
};

export const neoBadgeStyle: ViewStyle = {
  borderRadius: 999,
  borderWidth: 1.5,
  borderBottomWidth: 2.5,
  borderRightWidth: 2,
  borderColor: neoColors.black,
  paddingHorizontal: 8,
  paddingVertical: 3,
  flexDirection: 'row',
  alignItems: 'center',
  gap: 4,
};
