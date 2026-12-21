import { router } from 'expo-router';
import { ChevronRight, Moon, Sun, Sunrise } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { SECTION_LABELS } from '@/constants/course';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useCourses, useCreateCoursePlan } from '@/hooks/use-course';
import type { CoursePlan } from '@/types/assistant';
import type { CourseSection } from '@/types/course';

const SECTION_ICONS: Record<CourseSection, typeof Sun> = {
  MORNING: Sunrise,
  LUNCH: Sun,
  DINNER: Moon,
};
const MARKER_SIZE = 32;

/** 'YYYY-MM-DD' 를 '12월 24일' 로 바꿉니다. */
function formatDate(date: string) {
  const [, month, day] = date.split('-').map(Number);
  return `${month}월 ${day}일`;
}

type CoursePlanCardProps = {
  tripId: number;
  messageId: string;
  plan: CoursePlan;
  isRegistered: boolean;
  onRegistered: () => void;
};

/** AI 비서가 제안한 일정과 코스 등록 버튼. 여러 날이면 일차를 골라 봅니다. */
export function CoursePlanCard({
  tripId,
  messageId,
  plan,
  isRegistered,
  onRegistered,
}: CoursePlanCardProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { register, isRegistering } = useCreateCoursePlan(
    tripId,
    messageId,
    onRegistered,
  );
  const { data: courses } = useCourses(tripId);
  const selected = plan.days[selectedIndex] ?? plan.days[0];
  // 앱을 다시 켜면 등록 여부를 잊으므로, 제안한 장소가 모두 코스에 있는지로도 확인합니다.
  const isInCourse = plan.days.every(day => {
    const course = courses?.find(item => item.course_id === day.course_id);
    return day.places.every(({ place_id }) =>
      course?.places.some(item => item.place.place_id === place_id),
    );
  });
  const dayCount = plan.days.length;

  // 보고 있는 일차와 관계없이 제안한 모든 일차를 등록합니다.
  const handleRegister = () =>
    register({
      days: plan.days.map(day => ({
        course_id: day.course_id,
        date: day.date,
        places: day.places.map(({ place_id, section }) => ({
          place_id,
          section,
        })),
      })),
    });

  return (
    <View style={styles.card}>
      {dayCount > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabs}
        >
          {plan.days.map((day, index) => {
            const isSelected = day === selected;
            return (
              <Pressable
                key={day.course_id}
                accessibilityRole="tab"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelectedIndex(index)}
                style={[styles.tab, isSelected && styles.selectedTab]}
              >
                <AppText
                  style={[styles.tabLabel, isSelected && styles.selectedLabel]}
                >
                  {day.day}일차
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {selected?.date ? (
        <AppText style={styles.date}>{formatDate(selected.date)}</AppText>
      ) : null}

      <View>
        {selected?.places.map((place, index) => {
          const SectionIcon = SECTION_ICONS[place.section];
          const isLast = index === selected.places.length - 1;
          return (
            <View key={`${place.place_id}-${index}`} style={styles.place}>
              <View style={styles.rail}>
                <View style={styles.marker}>
                  <SectionIcon size={FontSize.title} color={Colors.brand} />
                </View>
                {!isLast && <View style={styles.line} />}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${place.place_name} 상세 보기`}
                onPress={() =>
                  router.push({
                    pathname: '/places/[placeId]',
                    params: { placeId: String(place.place_id), tripId },
                  })
                }
                style={({ pressed }) => [
                  styles.info,
                  !isLast && styles.infoSpacing,
                  pressed && styles.pressed,
                ]}
              >
                <AppText style={styles.section}>
                  {/* 점심 구간의 두 번째 곳부터는 식사 뒤 일정입니다. */}
                  {place.section === 'LUNCH' &&
                  selected.places[index - 1]?.section === 'LUNCH'
                    ? '오후'
                    : SECTION_LABELS[place.section]}
                </AppText>
                <View style={styles.nameRow}>
                  <AppText style={styles.name}>{place.place_name}</AppText>
                  <ChevronRight size={FontSize.title} color={Colors.textHint} />
                </View>
                {place.reason ? (
                  <AppText style={styles.reason}>{place.reason}</AppText>
                ) : null}
              </Pressable>
            </View>
          );
        })}
      </View>

      {isRegistered || isInCourse ? (
        <Button
          title="등록한 코스 보기"
          variant="outline"
          onPress={() =>
            router.push({
              pathname: '/trips/[tripId]/course',
              params: { tripId },
            })
          }
        />
      ) : (
        <Button
          title={
            isRegistering
              ? '등록 중…'
              : dayCount > 1
                ? `${dayCount}일 일정 코스에 등록`
                : '코스에 등록'
          }
          disabled={isRegistering}
          onPress={handleRegister}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.card,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  tabs: { gap: Spacing.sm },
  tab: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.pill,
    backgroundColor: Colors.lightBlue,
  },
  selectedTab: { backgroundColor: Colors.navy },
  tabLabel: { fontSize: FontSize.sm, fontWeight: '600', color: Colors.navy },
  selectedLabel: { color: Colors.surface },
  date: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.textStrong,
  },
  place: { flexDirection: 'row', gap: Spacing.sm + Spacing.xs },
  rail: { alignItems: 'center' },
  marker: {
    width: MARKER_SIZE,
    height: MARKER_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.highlight,
  },
  line: { flex: 1, width: 2, backgroundColor: Colors.stroke },
  info: { flex: 1, gap: Spacing.xs },
  infoSpacing: { paddingBottom: Spacing.md },
  pressed: { opacity: 0.6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  section: { fontSize: FontSize.xs, color: Colors.textHint },
  name: {
    flexShrink: 1,
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text,
  },
  reason: {
    fontSize: FontSize.sm,
    lineHeight: 19,
    color: Colors.textSecondary,
  },
});
