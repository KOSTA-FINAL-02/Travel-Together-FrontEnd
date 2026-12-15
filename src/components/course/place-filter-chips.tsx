import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';

export type PlaceFilter = 'ALL' | 'TOUR' | 'FOOD' | 'BOOKMARK';

const FILTERS: { value: PlaceFilter; label: string }[] = [
  { value: 'ALL', label: '전체' },
  { value: 'TOUR', label: '관광지' },
  { value: 'FOOD', label: '음식점' },
  { value: 'BOOKMARK', label: '북마크' },
];

type PlaceFilterChipsProps = {
  selected: PlaceFilter;
  onSelect: (filter: PlaceFilter) => void;
};

export function PlaceFilterChips({
  selected,
  onSelect,
}: PlaceFilterChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {FILTERS.map(filter => {
        const isSelected = filter.value === selected;
        return (
          <Pressable
            key={filter.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            onPress={() => onSelect(filter.value)}
          >
            <View style={[styles.chip, isSelected && styles.selectedChip]}>
              <AppText
                style={[styles.label, isSelected && styles.selectedLabel]}
              >
                {filter.label}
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
    paddingHorizontal: Spacing.lg,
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
