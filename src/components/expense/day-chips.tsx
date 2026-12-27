import { ScrollView, StyleSheet } from 'react-native';

import { DayChip } from '@/components/day-chip';
import { Spacing } from '@/constants/theme';

export type DayChipOption = {
  key: string;
  label: string;
  /** 날짜 (예: 12.18). 없으면 라벨만 보입니다. */
  subLabel?: string;
};

type DayChipsProps = {
  options: DayChipOption[];
  selectedKey: string;
  onSelect: (key: string) => void;
  /** true 면 선택하지 않은 칩이 회색으로 보입니다 (지출 등록) */
  isMuted?: boolean;
};

/** 가로로 스크롤되는 일차 선택 칩 */
export function DayChips({
  options,
  selectedKey,
  onSelect,
  isMuted = false,
}: DayChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      contentContainerStyle={styles.content}
    >
      {options.map(option => (
        <DayChip
          key={option.key}
          label={option.label}
          subLabel={option.subLabel}
          isSelected={option.key === selectedKey}
          isMuted={isMuted}
          onPress={() => onSelect(option.key)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  content: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    // 그림자가 잘리지 않게 위아래 여유를 둡니다.
    paddingVertical: Spacing.xs,
  },
});
