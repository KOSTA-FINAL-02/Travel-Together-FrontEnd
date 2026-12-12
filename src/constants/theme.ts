/**
 * 피그마(Travel Together) 기준 디자인 토큰. 색상·간격은 직접 적지 말고 여기 값을 사용합니다.
 * 디자인이 라이트 모드만 있어 다크 모드는 지원하지 않습니다.
 */
export const Colors = {
  main: '#6BA8FF',
  blue: '#0088FF',
  background: '#F4F9FD',
  surface: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#5F6C79',
  border: '#BCC4C9',
  danger: '#E5484D',
  kakao: '#FEE500',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 20,
} as const;

export const FontSize = {
  sm: 13,
  md: 15,
  lg: 18,
  xl: 24,
} as const;
