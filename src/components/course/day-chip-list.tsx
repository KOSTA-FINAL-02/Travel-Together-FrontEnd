import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Course } from '@/types/course';

/** 코스 화면에서 고른 칩. 일차 번호 또는 북마크 */
export type CourseTab = number | 'BOOKMARK';

/**
 * 칩 크기. 피그마(68×45)보다 조금 크게, 크기를 고정하기 전 일차 칩
 * (여백 16·8 + 두 줄 글자)과 비슷하게 맞췄습니다. 북마크 칩도 같은 크기입니다.
 */
const CHIP_WIDTH = 72;
export const CHIP_HEIGHT = 48;
/** 칩 줄이 지도 위에서 차지하는 높이: 위 여백 + 그림자 여유(위아래) + 칩 */
export const CHIP_ROW_HEIGHT = Spacing.xs + Spacing.xs * 2 + CHIP_HEIGHT;
/**
 * 칩 글자의 최대 확대 배율. 칩 크기가 고정이라 시스템 글자 크기를 그대로
 * 따르면 두 줄이 칩 밖으로 넘칩니다. 칩을 늘리지 않는 이유는 지도 위 여백
 * (CHIP_ROW_HEIGHT)이 칩 높이로 계산되기 때문입니다.
 */
const CHIP_MAX_FONT_SCALE = 1.2;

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
          <AppText
            maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
            style={[styles.label, isSelected && styles.selectedText]}
          >
            {label}
          </AppText>
          {subLabel !== null && (
            <AppText
              maxFontSizeMultiplier={CHIP_MAX_FONT_SCALE}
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
    width: CHIP_WIDTH,
    height: CHIP_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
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
