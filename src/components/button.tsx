import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'muted' | 'kakao' | 'navy';
  /** 글자 앞에 붙는 아이콘 */
  icon?: ReactNode;
  /**
   * md: 높이 48(기본)
   * lg: 높이 50, 굵은 16 글자 (로그인·회원가입 프레임)
   * sm: 높이 40, 좁은 좌우 여백. 목록 위 제목 줄처럼 아래 내용을 더 보여야 하는 곳
   */
  size?: 'sm' | 'md' | 'lg';
};

export function Button({
  title,
  variant = 'primary',
  disabled,
  icon,
  size = 'md',
  ...props
}: ButtonProps) {
  // Link asChild 는 함수형 style 을 전달하지 못하므로, 스타일은 안쪽 View 에 적용합니다.
  return (
    <Pressable accessibilityRole="button" disabled={disabled} {...props}>
      {({ pressed }) => (
        <View
          style={[
            styles.base,
            styles[variant],
            size === 'lg' && styles.large,
            size === 'sm' && styles.small,
            (pressed || disabled) && styles.dimmed,
          ]}
        >
          {icon}
          <AppText
            style={[
              styles.label,
              size === 'lg' && styles.largeLabel,
              (variant === 'primary' || variant === 'navy') && styles.onPrimary,
              variant === 'kakao' && size === 'lg' && styles.onKakao,
            ]}
          >
            {title}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    flexDirection: 'row',
    gap: Spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
  primary: { backgroundColor: Colors.main },
  secondary: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  /** secondary 보다 연한 외곽선 */
  outline: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.stroke,
  },
  /** 되돌리거나 빼는 동작 */
  muted: { backgroundColor: Colors.borderLight },
  kakao: { backgroundColor: Colors.kakao },
  /** 파란 카드 위의 진한 버튼 */
  navy: { backgroundColor: Colors.navy },
  dimmed: { opacity: 0.6 },
  large: { minHeight: 50 },
  small: { minHeight: 40, paddingHorizontal: Spacing.sm + Spacing.xs },
  largeLabel: { fontSize: FontSize.title, fontWeight: '700' },
  onKakao: { color: Colors.kakaoText },
  label: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  onPrimary: { color: Colors.surface },
});
