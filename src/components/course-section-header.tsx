import { Moon, Sun, Sunrise } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { SECTION_LABELS } from '@/constants/course';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import type { CourseSection } from '@/types/course';

const SECTION_ICONS: Record<CourseSection, typeof Sun> = {
  MORNING: Sunrise,
  LUNCH: Sun,
  DINNER: Moon,
};

type CourseSectionHeaderProps = { section: CourseSection };

/** 코스의 구간 제목 한 줄: 아이콘, 이름, 가로선 */
export function CourseSectionHeader({ section }: CourseSectionHeaderProps) {
  const SectionIcon = SECTION_ICONS[section];
  return (
    <View style={styles.header}>
      <SectionIcon size={FontSize.title} color={Colors.text} />
      <AppText style={styles.title}>{SECTION_LABELS[section]}</AppText>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    // 점심·저녁 제목 위에는 앞 카드의 점선이 있어 간격을 좁게 둡니다. 아침도 같게 맞춥니다.
    marginTop: Spacing.xs / 2,
    // 제목과 첫 카드 사이 간격은 카드의 위 여백(Spacing.xs)이 맡습니다.
  },
  title: { fontSize: FontSize.body, color: Colors.text },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
  },
});
