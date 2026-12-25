import { router } from 'expo-router';
import { ChevronRight, Moon, Sun, Sunrise } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CourseSectionHeader } from '@/components/course-section-header';
import { PressableScale } from '@/components/pressable-scale';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import {
  COURSE_SECTIONS,
  useCourses,
  useCreateCoursePlan,
  useIsUpdatingCourse,
} from '@/hooks/use-course';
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
  /** 이 카드의 등록 요청이 성공했는지 */
  isRegistered: boolean;
  /** 보낸 등록 요청의 결과를 알 수 없는지 */
  isUnconfirmed: boolean;
  onRegistered: () => void;
  onUnconfirmed: () => void;
};

/** AI 비서가 제안한 일정과 코스 등록 버튼. 여러 날이면 일차를 골라 봅니다. */
export function CoursePlanCard({
  tripId,
  messageId,
  plan,
  isRegistered,
  isUnconfirmed,
  onRegistered,
  onUnconfirmed,
}: CoursePlanCardProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const { register, isRegistering } = useCreateCoursePlan(
    tripId,
    messageId,
    onRegistered,
    onUnconfirmed,
  );
  // 다른 카드나 코스 화면에서 이 여행의 코스를 바꾸는 중이면 끝날 때까지 보내지 않습니다.
  const isUpdatingCourse = useIsUpdatingCourse(tripId);
  const {
    data: courses,
    isError: hasCourseError,
    refetch: reloadCourses,
  } = useCourses(tripId);
  const selected = plan.days[selectedIndex] ?? plan.days[0];
  const findCourse = (courseId: number) =>
    courses?.find(item => item.course_id === courseId);
  // 지금 코스가 추천대로인지 봅니다. 요청의 성공 여부와는 별개이고, 일차·장소·구간이 모두 맞아야 합니다.
  // 다른 장소가 더 있으면 교체할 수 있게 등록 버튼을 남깁니다.
  const isInCourse = plan.days.every(day => {
    const course = findCourse(day.course_id);
    return (
      course?.places.length === day.places.length &&
      day.places.every(({ place_id, section }) =>
        course.places.some(
          item => item.place.place_id === place_id && item.section === section,
        ),
      )
    );
  });
  const dayCount = plan.days.length;

  // 보고 있는 일차와 관계없이 제안한 모든 일차를 등록합니다.
  const registerPlan = (replace: boolean) =>
    register({
      replace,
      days: plan.days.map(day => ({
        course_id: day.course_id,
        date: day.date,
        places: day.places.map(({ place_id, section }) => ({
          place_id,
          section,
        })),
      })),
    });

  // 등록할 일차에 담긴 장소가 있으면 더할지 바꿀지 고르게 합니다.
  const handleRegister = () => {
    const hasPlaces = plan.days.some(
      day => (findCourse(day.course_id)?.places.length ?? 0) > 0,
    );
    if (!hasPlaces) {
      registerPlan(false);
      return;
    }
    Alert.alert(
      '어떻게 등록할까요?',
      '교체하면 추천받은 일차의 기존 장소와 메모가 사라져요. 지출이 연결된 장소는 남아요.',
      [
        { text: '취소', style: 'cancel' },
        { text: '기존 일정에 추가', onPress: () => registerPlan(false) },
        {
          text: '새 일정으로 교체',
          style: 'destructive',
          onPress: () => registerPlan(true),
        },
      ],
    );
  };

  // 챗봇은 보통 여행 화면 위에 열려 있습니다. 여행 화면을 또 쌓지 않고 그 화면으로 돌아갑니다.
  const openCourse = () =>
    router.dismissTo({
      pathname: '/trips/[tripId]/course',
      params: { tripId },
    });

  // 먼저 결과를 확인하게 하고, 다시 보내는 것은 중복을 알린 뒤에 합니다.
  const confirmRegisterAgain = () =>
    Alert.alert(
      '다시 등록할까요?',
      '앞선 요청이 이미 반영됐을 수 있어요. 코스를 먼저 확인해 주세요.',
      [
        { text: '취소', style: 'cancel' },
        { text: '다시 등록', onPress: handleRegister },
      ],
    );

  const registerTitle =
    dayCount > 1 ? `${dayCount}일 일정 코스에 등록` : '코스에 등록';

  const renderPlace = (
    place: CoursePlan['days'][number]['places'][number],
    index: number,
    places: CoursePlan['days'][number]['places'],
  ) => {
    const SectionIcon = SECTION_ICONS[place.section];
    // 세로선은 같은 구간의 장소끼리만 잇습니다.
    const isLast = index === places.length - 1;
    return (
      <View key={`${place.place_id}-${index}`} style={styles.place}>
        <View style={styles.rail}>
          <View style={styles.marker}>
            <SectionIcon size={FontSize.title} color={Colors.brand} />
          </View>
          {!isLast && <View style={styles.line} />}
        </View>
        <PressableScale
          feedback="fade"
          accessibilityRole="button"
          accessibilityLabel={`${place.place_name} 상세 보기`}
          onPress={() =>
            router.push({
              pathname: '/places/[placeId]',
              params: { placeId: String(place.place_id), tripId },
            })
          }
          containerStyle={styles.infoArea}
          style={[styles.info, !isLast && styles.infoSpacing]}
        >
          <View style={styles.nameRow}>
            <AppText style={styles.name}>{place.place_name}</AppText>
            <ChevronRight size={FontSize.title} color={Colors.textHint} />
          </View>
          {place.reason ? (
            <AppText style={styles.reason}>{place.reason}</AppText>
          ) : null}
        </PressableScale>
      </View>
    );
  };

  const renderAction = () => {
    if (isRegistered || isInCourse) {
      return (
        <Button
          title={isRegistered ? '등록한 코스 보기' : '코스에 있는 일정 보기'}
          variant="outline"
          onPress={openCourse}
        />
      );
    }
    if (isRegistering) {
      return <Button title="등록 중…" disabled />;
    }
    // 코스를 모르면 추천대로 담겼는지 판정할 수 없어 등록을 막습니다.
    if (!courses) {
      return hasCourseError ? (
        <Button
          title="코스 다시 불러오기"
          variant="outline"
          onPress={() => reloadCourses()}
        />
      ) : (
        <Button title="코스 확인 중…" disabled />
      );
    }
    if (isUnconfirmed) {
      return (
        <>
          <AppText style={styles.reason}>
            앞선 등록 결과를 확인하지 못했어요.
          </AppText>
          <Button title="코스 확인하기" onPress={openCourse} />
          <Button
            title="다시 등록"
            variant="outline"
            disabled={isUpdatingCourse}
            onPress={confirmRegisterAgain}
          />
        </>
      );
    }
    return (
      <Button
        title={registerTitle}
        disabled={isUpdatingCourse}
        onPress={handleRegister}
      />
    );
  };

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

      {/* 코스 화면처럼 장소가 없어도 세 구간을 모두 보여 줍니다. */}
      <View>
        {COURSE_SECTIONS.map(section => {
          const places =
            selected?.places.filter(place => place.section === section) ?? [];
          return (
            <View key={section} style={styles.group}>
              <CourseSectionHeader section={section} />
              {places.length > 0 ? (
                <View>{places.map(renderPlace)}</View>
              ) : (
                <AppText style={styles.emptySection}>장소가 없어요.</AppText>
              )}
            </View>
          );
        })}
      </View>

      {renderAction()}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.md,
    marginTop: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.card,
    borderCurve: 'continuous',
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
  group: { gap: Spacing.sm },
  emptySection: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    paddingBottom: Spacing.sm,
    paddingLeft: Spacing.sm,
  },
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
  infoArea: { flex: 1 },
  info: { gap: Spacing.xs },
  infoSpacing: { paddingBottom: Spacing.md },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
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
