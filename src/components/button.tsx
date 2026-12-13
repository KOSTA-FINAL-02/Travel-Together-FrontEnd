import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type PressableProps } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  variant?: 'primary' | 'secondary' | 'kakao';
  /** 글자 앞에 붙는 아이콘 */
  icon?: ReactNode;
};

export function Button({
  title,
  variant = 'primary',
  disabled,
  icon,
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
            (pressed || disabled) && styles.dimmed,
          ]}
        >
          {icon}
          <AppText
            style={[styles.label, variant === 'primary' && styles.onPrimary]}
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
  kakao: { backgroundColor: Colors.kakao },
  dimmed: { opacity: 0.6 },
  label: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  onPrimary: { color: Colors.surface },
});
