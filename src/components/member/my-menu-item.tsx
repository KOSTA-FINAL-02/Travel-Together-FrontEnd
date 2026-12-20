import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Spacing } from '@/constants/theme';

type MyMenuItemProps = {
  label: string;
  /** 글자 앞 아이콘 */
  icon: ReactNode;
  /** 위험한 동작(로그아웃 등)은 빨간 글자로 보입니다. */
  isDanger?: boolean;
  onPress: () => void;
};

/** 마이페이지 아래쪽 목록의 한 줄 */
export function MyMenuItem({
  label,
  icon,
  isDanger = false,
  onPress,
}: MyMenuItemProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {({ pressed }) => (
        <View style={[styles.item, pressed && styles.pressed]}>
          {icon}
          <AppText style={[styles.label, isDanger && styles.danger]}>
            {label}
          </AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  pressed: { opacity: 0.6 },
  label: {
    flex: 1,
    fontSize: FontSize.title,
    fontWeight: '600',
    color: Colors.text,
  },
  danger: { color: Colors.danger },
});
