import type { TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Spacing } from '@/constants/theme';

// ref 타입이 RN 0.88 의 View 타입과 맞지 않아 제외합니다(값은 ...props 로 전달됩니다).
type TopTabButtonProps = Omit<TabTriggerSlotProps, 'ref'> & { label: string };

/** 여행 상세 상단 탭(코스·지출·채팅·상세) 버튼 */
export function TopTabButton({
  label,
  isFocused,
  style,
  ...props
}: TopTabButtonProps) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      {...props}
      style={styles.button}
    >
      <AppText style={[styles.label, isFocused && styles.focusedLabel]}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    alignItems: 'center',
    paddingTop: Spacing.md,
    // 아래 2 는 TopTabIndicator 의 밑줄 자리입니다.
    paddingBottom: Spacing.md + 2,
  },
  label: { fontSize: FontSize.md, color: Colors.textSecondary },
  focusedLabel: { color: Colors.main, fontWeight: '600' },
});
