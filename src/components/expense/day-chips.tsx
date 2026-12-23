import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

/** 코스 페이지(DayChipList)와 동일한 일차 칩 크기 */
const CHIP_WIDTH = 72;
const CHIP_HEIGHT = 48;
const CHIP_MAX_FONT_SCALE = 1.2;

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
      {options.map(option => {
        const isSelected = option.key === selectedKey;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(option.key)}
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.chip,
                  isMuted && styles.mutedChip,
                  isSelected && styles.selectedChip,
                  pressed && styles.pressed,
                ]}
              >
                <AppText
                  maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
                  style={[styles.label, isSelected && styles.selectedText]}
                >
                  {option.label}
                </AppText>
                {option.subLabel !== undefined && (
                  <AppText
                    maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
                    style={[styles.subLabel, isSelected && styles.selectedText]}
                  >
                    {option.subLabel}
                  </AppText>
                )}
              </View>
            )}
          </Pressable>
        );
      })}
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
  chip: {
    width: CHIP_WIDTH,
    height: CHIP_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  mutedChip: { backgroundColor: Colors.borderLight, boxShadow: undefined },
  selectedChip: { backgroundColor: Colors.main },
  pressed: { opacity: 0.6 },
  label: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  subLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  selectedText: { color: Colors.surface },
});
