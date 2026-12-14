import { Link, router, useLocalSearchParams } from 'expo-router';
import { Moon, Sun, Sunrise } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, SectionList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { CoursePlaceItem } from '@/components/course/course-place-item';
import { type CourseTab, DayChipList } from '@/components/course/day-chip-list';
import { type MapPlace, PlaceMap } from '@/components/place-map';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useCourses } from '@/hooks/use-course';
import type { CoursePlace, CourseSection } from '@/types/course';

/** 목록의 한 줄: 장소와 하루 전체 번호(지도 마커 번호와 같음) */
type CoursePlaceRow = { coursePlace: CoursePlace; order: number };

/** SectionList 에 넘기는 구간 하나 */
type PlaceSection = {
  section: CourseSection;
  title: string;
  data: CoursePlaceRow[];
};

/** 화면에 보여 줄 구간 순서와 이름. 장소가 없어도 세 구간을 모두 보여 줍니다. */
const SECTION_TITLES: { section: CourseSection; title: string }[] = [
  { section: 'MORNING', title: '아침' },
  { section: 'LUNCH', title: '점심' },
  { section: 'DINNER', title: '저녁' },
];

const SECTION_ICONS: Record<CourseSection, typeof Sun> = {
  MORNING: Sunrise,
  LUNCH: Sun,
  DINNER: Moon,
};

export default function CourseScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const {
    data: courses,
    isPending,
    isError,
    refetch,
  } = useCourses(Number(tripId));
  const [selectedTab, setSelectedTab] = useState<CourseTab>(1);
  const [pressedCoursePlaceId, setPressedCoursePlaceId] = useState<
    number | null
  >(null);

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.main} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.center}>
        <AppText style={styles.message}>코스를 불러오지 못했어요.</AppText>
        <Button title="다시 시도" onPress={() => void refetch()} />
      </View>
    );
  }

  if (courses.length === 0) {
    return (
      <View style={styles.center}>
        <AppText style={styles.message}>아직 일차가 없어요.</AppText>
      </View>
    );
  }

  // 고른 일차가 없으면(다시 불러온 뒤 사라진 경우 등) 첫 일차를 보여 줍니다.
  const selectedCourse =
    selectedTab === 'BOOKMARK'
      ? null
      : (courses.find(course => course.day === selectedTab) ?? courses[0]);

  // 아침 → 점심 → 저녁 순으로 이미 정렬되어 있으므로, 배열 순서가 곧 하루 전체 번호입니다.
  const rows: CoursePlaceRow[] = (selectedCourse?.places ?? []).map(
    (coursePlace, index) => ({ coursePlace, order: index + 1 }),
  );
  const sections: PlaceSection[] = SECTION_TITLES.map(({ section, title }) => ({
    section,
    title,
    data: rows.filter(row => row.coursePlace.section === section),
  }));
  const mapPlaces: MapPlace[] = rows.map(({ coursePlace, order }) => ({
    id: coursePlace.course_place_id,
    order,
    name: coursePlace.place.place_name,
    latitude: coursePlace.place.y,
    longitude: coursePlace.place.x,
  }));

  function handleSelectTab(tab: CourseTab) {
    setSelectedTab(tab);
    // 다른 날의 장소가 강조된 채로 남지 않게 지웁니다.
    setPressedCoursePlaceId(null);
  }

  function handlePressPlace(placeId: number) {
    router.push({
      pathname: '/places/[placeId]',
      params: { placeId: String(placeId) },
    });
  }

  return (
    <View style={styles.screen}>
      <View style={styles.mapArea}>
        <PlaceMap places={mapPlaces} onMarkerPress={setPressedCoursePlaceId} />
        <View style={styles.chipOverlay}>
          <DayChipList
            courses={courses}
            selectedTab={selectedCourse?.day ?? 'BOOKMARK'}
            onSelect={handleSelectTab}
          />
        </View>
      </View>

      {/* 아래쪽만 안전 영역을 피합니다. (안드로이드 하단 바, 아이폰 홈 인디케이터) */}
      <SafeAreaView style={styles.panel} edges={['bottom']}>
        {selectedCourse === null ? (
          <View style={styles.panelBody}>
            <AppText style={styles.panelTitle}>북마크</AppText>
            <AppText style={styles.message}>북마크는 준비 중이에요.</AppText>
          </View>
        ) : selectedCourse.places.length === 0 ? (
          <View style={styles.panelBody}>
            <AppText style={styles.panelTitle}>
              {selectedCourse.day}일차
            </AppText>
            <AppText style={styles.message}>추가된 장소가 없어요.</AppText>
            <Link
              href={{
                pathname: '/trips/[tripId]/course/add',
                params: { tripId },
              }}
              asChild
            >
              <Button title="일정 추가" />
            </Link>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={row => String(row.coursePlace.course_place_id)}
            stickySectionHeadersEnabled={false}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <View style={styles.listHeader}>
                <AppText style={styles.panelTitle}>
                  {selectedCourse.day}일차
                </AppText>
                <Link
                  href={{
                    pathname: '/trips/[tripId]/course/edit',
                    params: { tripId },
                  }}
                  asChild
                >
                  <Button title="일정 수정" />
                </Link>
              </View>
            }
            renderSectionHeader={({ section }) => {
              const SectionIcon = SECTION_ICONS[section.section];
              return (
                <View style={styles.sectionHeader}>
                  <SectionIcon size={FontSize.title} color={Colors.text} />
                  <AppText style={styles.sectionTitle}>{section.title}</AppText>
                  <View style={styles.sectionLine} />
                </View>
              );
            }}
            renderSectionFooter={({ section }) =>
              section.data.length === 0 ? (
                <AppText style={styles.emptySection}>장소가 없어요.</AppText>
              ) : null
            }
            renderItem={({ item }) => (
              <CoursePlaceItem
                order={item.order}
                name={item.coursePlace.place.place_name}
                detail={item.coursePlace.place.detail}
                isHighlighted={
                  item.coursePlace.course_place_id === pressedCoursePlaceId
                }
                onPress={() =>
                  handlePressPlace(item.coursePlace.place.place_id)
                }
              />
            )}
          />
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.background,
  },
  message: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  mapArea: { height: '40%' },
  chipOverlay: {
    position: 'absolute',
    top: Spacing.md,
    left: 0,
    right: 0,
  },
  panel: { flex: 1, backgroundColor: Colors.surface },
  panelBody: { padding: Spacing.md, gap: Spacing.md },
  panelTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  listContent: { padding: Spacing.md },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.xs,
  },
  sectionTitle: { fontSize: FontSize.body, color: Colors.text },
  sectionLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
  },
  emptySection: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    paddingVertical: Spacing.sm,
    paddingLeft: Spacing.sm,
  },
});
