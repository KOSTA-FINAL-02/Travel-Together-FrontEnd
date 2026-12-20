import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { PLACE_CATEGORIES } from '@/constants/place-category';
import type { CategoryCode } from '@/types/place';

/** 선택한 카테고리. null 이면 전체입니다. */
export type PlaceCategoryFilter = CategoryCode | null;

const CHIPS: { value: PlaceCategoryFilter; label: string }[] = [
  { value: null, label: '전체' },
  ...PLACE_CATEGORIES.map(({ code, label }) => ({ value: code, label })),
];

type PlaceCategoryChipsProps = {
  selected: PlaceCategoryFilter;
  onSelect: (category: PlaceCategoryFilter) => void;
};

/** 지도 위에 띄우는 카테고리 칩 줄 (전체 + 서버 카테고리) */
export function PlaceCategoryChips({
  selected,
  onSelect,
}: PlaceCategoryChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={styles.row}
    >
      {CHIPS.map(chip => {
        const isSelected = chip.value === selected;
        return (
          <Pressable
            key={chip.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(chip.value)}
          >
            <View style={[styles.chip, isSelected && styles.selectedChip]}>
              <AppText
                style={[styles.label, isSelected && styles.selectedLabel]}
              >
                {chip.label}
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    // 그림자가 잘리지 않게 위아래 여유를 둡니다.
    paddingVertical: Spacing.xs,
  },
  chip: {
    paddingHorizontal: Spacing.sm + Spacing.xs,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  selectedChip: { backgroundColor: Colors.main },
  label: { fontSize: FontSize.body, color: Colors.text },
  selectedLabel: { color: Colors.surface },
});
