import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Course } from '@/types/course';

/** 코스 화면에서 고른 칩. 일차 번호 또는 북마크 */
export type CourseTab = number | 'BOOKMARK';

type DayChipListProps = {
  courses: Pick<Course, 'day' | 'date'>[];
  selectedTab: CourseTab;
  onSelect: (tab: CourseTab) => void;
};

/**
 * 북마크 칩(왼쪽 고정)과 일차 칩들(가로 스크롤)을 한 줄로 보여 줍니다.
 * [ 북마크 ] [ 1일차 2일차 3일차 … ← 이 부분만 스크롤 ]
 */
export function DayChipList({
  courses,
  selectedTab,
  onSelect,
}: DayChipListProps) {
  return (
    <View style={styles.row}>
      <Chip
        label="북마크"
        isSelected={selectedTab === 'BOOKMARK'}
        onPress={() => onSelect('BOOKMARK')}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {courses.map(course => (
          <Chip
            key={course.day}
            label={`${course.day}일차`}
            subLabel={course.date === null ? null : formatMonthDay(course.date)}
            isSelected={selectedTab === course.day}
            onPress={() => onSelect(course.day)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

type ChipProps = {
  label: string;
  subLabel?: string | null;
  isSelected: boolean;
  onPress: () => void;
};

/** 칩 하나. 이 파일 안에서만 씁니다. */
function Chip({ label, subLabel = null, isSelected, onPress }: ChipProps) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: isSelected }}
      onPress={onPress}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.chip,
            isSelected && styles.selectedChip,
            pressed && styles.pressed,
          ]}
        >
          <AppText style={[styles.label, isSelected && styles.selectedText]}>
            {label}
          </AppText>
          {subLabel !== null && (
            <AppText
              style={[styles.subLabel, isSelected && styles.selectedText]}
            >
              {subLabel}
            </AppText>
          )}
        </View>
      )}
    </Pressable>
  );
}

/** 'YYYY-MM-DD' → 'MM.DD' */
function formatMonthDay(date: string) {
  return date.slice(5).replace('-', '.');
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingLeft: Spacing.md,
  },
  scroll: { flex: 1 },
  scrollContent: {
    gap: Spacing.sm,
    paddingRight: Spacing.md,
    // 그림자가 잘리지 않게 위아래 여유를 둡니다.
    paddingVertical: Spacing.xs,
  },
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  selectedChip: { backgroundColor: Colors.main },
  pressed: { opacity: 0.6 },
  label: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text },
  subLabel: { fontSize: FontSize.xs, color: Colors.textSecondary },
  selectedText: { color: Colors.surface },
});
