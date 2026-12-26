import { ScrollView, StyleSheet, View } from 'react-native';

import { DAY_CHIP_HEIGHT, DayChip } from '@/components/day-chip';
import { Spacing } from '@/constants/theme';
import type { Course } from '@/types/course';

/** 코스 화면에서 고른 칩. 일차 번호 또는 북마크 */
export type CourseTab = number | 'BOOKMARK';

/** 칩 줄이 지도 위에서 차지하는 높이: 위 여백 + 그림자 여유(위아래) + 칩 */
export const CHIP_ROW_HEIGHT = Spacing.sm + Spacing.xs * 2 + DAY_CHIP_HEIGHT;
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
      <DayChip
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
          <DayChip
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
});
