import {
  Link,
  router,
  useLocalSearchParams,
  usePreventRemove,
} from 'expo-router';
import { Moon, Sun, Sunrise } from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SectionList,
  StyleSheet,
  View,
} from 'react-native';
import ReorderableList from 'react-native-reorderable-list';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import {
  BookmarkPanel,
  type BookmarkRow,
} from '@/components/course/bookmark-panel';
import { CourseEditItem } from '@/components/course/course-edit-item';
import { CoursePlaceItem } from '@/components/course/course-place-item';
import { PanelHeader } from '@/components/course/panel-header';
import {
  CHIP_ROW_HEIGHT,
  type CourseTab,
  DayChipList,
} from '@/components/course/day-chip-list';
import { DayPickerSheet } from '@/components/day-picker-sheet';
import { type MapPlace, PlaceMap } from '@/components/place-map';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import {
  getCourseDays,
  useAddCoursePlaces,
  useIsAddingCoursePlaces,
  useCourses,
  useRefetchCourses,
  useUpdateCourse,
} from '@/hooks/use-course';
import {
  confirmLeaveCourseDraft,
  COURSE_SECTIONS,
  isCurrentEditSession,
  type DraftPlace,
  type EditRow,
  isDraftChanged,
  toDraftPlace,
  toEditRows,
  toUpdateCourseRequest,
  useCourseDraft,
} from '@/hooks/use-course-draft';
import { usePlaces } from '@/hooks/use-place';
import type { Course, CourseSection } from '@/types/course';
import type { Place } from '@/types/place';

/** 목록의 한 줄: 장소와 하루 전체 번호(지도 마커 번호와 같음). 삭제 표시된 장소는 번호가 없습니다. */
type PlaceRow = DraftPlace & { order: number | null };

/** SectionList 에 넘기는 구간 하나 */
type PlaceSection = {
  section: CourseSection;
  title: string;
  data: PlaceRow[];
};

/** 구간 이름. 장소가 없어도 세 구간을 모두 보여 줍니다. */
const SECTION_TITLES: Record<CourseSection, string> = {
  MORNING: '아침',
  LUNCH: '점심',
  DINNER: '저녁',
};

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
    // 조회 중이거나, 받아 둔 목록은 있지만 마지막 조회가 실패했으면 최신 version 을 모릅니다.
    isFetching: isFetchingCourses,
    isRefetchError: isCoursesRefetchError,
    refetch,
  } = useCourses(Number(tripId));
  const { draft, startEditing, toggleDeleted, movePlace, stopEditing } =
    useCourseDraft(Number(tripId));
  const { mutate: saveCourse, isPending: isSaving } = useUpdateCourse(
    Number(tripId),
  );
  const refetchCourses = useRefetchCourses(Number(tripId));
  const [selectedTab, setSelectedTab] = useState<CourseTab>(1);
  const [pressedPlaceKey, setPressedPlaceKey] = useState<string | null>(null);
  // 북마크는 장소 도메인 값입니다. (API 가 생기기 전까지 usePlaces 는 목 데이터)
  const { places: allPlaces, toggleBookmark } = usePlaces();
  // 북마크 칩을 보는 동안 핀을 눌러 북마크를 푼 장소. 실수로 눌러도 다시 누를 수 있게
  // 줄을 남겨 두고, 다른 칩으로 옮겨 가면 비웁니다.
  const [unpinnedPlaceIds, setUnpinnedPlaceIds] = useState<number[]>([]);
  // 북마크 줄의 [일정 추가]를 눌러 담을 일차를 고르는 중인 장소
  const [pickingPlace, setPickingPlace] = useState<Place | null>(null);
  const { mutate: addCoursePlaces } = useAddCoursePlaces(Number(tripId));
  // 다른 화면(장소 상세 등)에서 담는 중이어도 막습니다.
  const isAddingPlace = useIsAddingCoursePlaces(Number(tripId));
  // [일정 수정]은 담는 중이 아니고, 최신 코스를 받아 둔 상태(조회 중·조회 실패가 아님)에서만 시작합니다.
  const canStartEditing =
    !isAddingPlace && !isFetchingCourses && !isCoursesRefetchError;
  // [다시 불러오기]를 기다리는 수정 회차. 회차로 기억해야, 기다리는 사이
  // 나갔다 와서 새로 시작한 초안은 잠기지 않습니다.
  const [reloadingSessionId, setReloadingSessionId] = useState<number | null>(
    null,
  );
  const isReloading = draft !== null && draft.sessionId === reloadingSessionId;
  // 저장 중이거나 다시 불러오는 중에는 초안을 고치지 못하게 잠급니다.
  // (다시 불러오기가 성공하면 초안을 버리므로, 그 사이 고친 내용까지 사라지지 않게)
  const isBusy = isSaving || isReloading;

  // 저장하지 않은 변경이 있으면 뒤로 가기(헤더 버튼, 안드로이드 뒤로, iOS 밀기)를 막고 묻습니다.
  // 저장 중이면 기다려 달라고만 안내합니다. [나가기]를 누르면 초안을 버리고 멈춰 두었던 뒤로 가기를 이어서 실행합니다.
  // 탭 이동은 여행 탭 바((tabs)/_layout.tsx)가 같은 경고로 막습니다.
  // 훅이라 아래의 조기 return 보다 위에 둡니다.
  const hasUnsavedChanges = draft !== null && isDraftChanged(draft);
  usePreventRemove(hasUnsavedChanges, ({ repeat }) => {
    confirmLeaveCourseDraft(Number(tripId), repeat);
  });

  if (isPending) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={Colors.main} />
      </View>
    );
  }

  // 처음 불러오기에 실패해 보여 줄 데이터가 없을 때만 에러 화면을 띄웁니다.
  // 이미 받은 목록이 있으면 다시 조회에 실패해도 그 목록(과 수정 중인 초안)을 계속 보여 줍니다.
  if (courses === undefined) {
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

  const isEditing = draft !== null;
  // 고른 일차가 없으면(다시 불러온 뒤 사라진 경우 등) 첫 일차를 보여 줍니다.
  const selectedCourse =
    selectedTab === 'BOOKMARK'
      ? null
      : (courses.find(course => course.day === selectedTab) ?? courses[0]);

  // 수정 중이면 초안을, 아니면 서버 데이터를 같은 모양(DraftPlace)으로 바꿔 씁니다.
  // 둘 다 아침 → 점심 → 저녁 순으로 정렬되어 있습니다.
  const places =
    draft?.places ?? selectedCourse?.places.map(toDraftPlace) ?? [];
  const rows = numberPlaces(places);
  const sections: PlaceSection[] = COURSE_SECTIONS.map(section => ({
    section,
    title: SECTION_TITLES[section],
    data: rows.filter(row => row.section === section),
  }));
  const bookmarkRows: BookmarkRow[] = allPlaces
    .filter(
      place => place.is_bookmarked || unpinnedPlaceIds.includes(place.place_id),
    )
    .map(place => ({ place, days: getCourseDays(courses, place.place_id) }));
  // 지도는 삭제 표시되지 않은 장소만 번호 순으로 그립니다. 수정 중에는 초안을 바로 따라갑니다.
  // 북마크 칩이면 북마크 장소를 번호·경로 없이 그립니다.
  const mapPlaces: MapPlace[] =
    selectedTab === 'BOOKMARK'
      ? bookmarkRows.map(({ place }, index) => ({
          id: String(place.place_id),
          order: index + 1,
          name: place.place_name,
          latitude: place.y,
          longitude: place.x,
          // 북마크를 푼 장소는 줄처럼 마커도 남기되 회색으로 구분합니다.
          isMuted: !place.is_bookmarked,
        }))
      : rows.flatMap(row =>
          row.order === null
            ? []
            : [
                {
                  id: row.key,
                  order: row.order,
                  name: row.place.place_name,
                  latitude: row.place.y,
                  longitude: row.place.x,
                },
              ],
        );

  function handleSelectTab(tab: CourseTab) {
    setSelectedTab(tab);
    // 다른 날의 장소가 강조된 채로 남지 않게 지웁니다.
    setPressedPlaceKey(null);
    // 북마크를 푼 장소는 다음에 북마크 칩을 고를 때 목록에서 빠집니다.
    setUnpinnedPlaceIds([]);
  }

  function handleToggleBookmark(placeId: number) {
    const place = allPlaces.find(item => item.place_id === placeId);
    if (place?.is_bookmarked) {
      setUnpinnedPlaceIds(current => [...current, placeId]);
    }
    toggleBookmark(placeId);
  }

  /**
   * 북마크 제목 줄의 [장소 추가]: 일차 없이 장소 찾기 화면으로 갑니다.
   * 그 화면에서는 북마크만 하고, 일차에 담기는 북마크 줄의 [일정 추가]로 합니다.
   */
  function handlePressAddPlace() {
    router.push({ pathname: '/trips/[tripId]/course/add', params: { tripId } });
  }

  /** 일차 고르기 창의 [담기]: 그 일차 저녁 맨 끝에 추가합니다. */
  function handlePickDay(place: Place, day: number) {
    setPickingPlace(null);
    const course = courses?.find(item => item.day === day);
    // 담는 중에 한 번 더 눌려도 두 번 담기지 않게 합니다.
    if (course === undefined || isAddingPlace) return;
    addCoursePlaces(
      { courseId: course.course_id, placeIds: [place.place_id] },
      {
        onError: () =>
          Alert.alert('일정에 담지 못했어요', '잠시 후 다시 시도해 주세요.'),
      },
    );
  }

  function handlePressPlace(placeId: number) {
    router.push({
      pathname: '/places/[placeId]',
      params: {
        placeId: String(placeId),
        tripId,
        // 북마크에서 열면 장소 상세에 [일정 추가](일차 고르기)가 있고, 일차 탭에서 열면 없습니다.
        ...(selectedCourse === null && { from: 'bookmark' }),
      },
    });
  }

  /** 수정 모드 완료 버튼의 글자 */
  function getFinishTitle() {
    if (isSaving) return '저장 중…';
    if (isReloading) return '불러오는 중…';
    return '완료';
  }

  function handleStartEditing(course: Course) {
    // 장소를 담는 중이거나 최신 코스를 아직 못 받았으면, 옛 version 으로 초안이 시작돼
    // 저장이 충돌로 거절되고 고친 내용이 사라집니다. 최신 코스를 받은 뒤에 시작합니다.
    if (!canStartEditing) return;
    if (!startEditing(course)) {
      Alert.alert(
        '다른 화면에서 수정 중이에요',
        '그 화면에서 저장하거나 나간 뒤 다시 시도해 주세요.',
      );
    }
  }

  function handleFinishEditing() {
    if (draft === null) return;

    // 바뀐 게 없으면 저장하지 않습니다. (괜히 version 이 올라 다른 멤버가 충돌을 겪지 않게)
    if (!isDraftChanged(draft)) {
      stopEditing();
      return;
    }

    saveCourse(
      { courseId: draft.courseId, body: toUpdateCourseRequest(draft) },
      {
        // 서버 쓰기(PUT)가 끝나면 불립니다. 다시 조회는 기다리지 않습니다.
        onSuccess: result => {
          if (result.type === 'SAVED') {
            stopEditing();
            return;
          }
          // 충돌: 고친 내용은 저장할 수 없으니 최신 목록을 받아 옵니다.
          // 받는 동안 편집은 잠기지만, 나가기·탭 이동은 막지 않습니다.
          void handleReload(draft.sessionId);
        },
        // 그 밖의 실패는 초안을 남겨 두고 다시 완료를 누를 수 있게 합니다.
        onError: () =>
          Alert.alert('저장하지 못했어요', '잠시 후 다시 시도해 주세요.'),
      },
    );
  }

  /** 충돌 뒤 최신 일정을 받았을 때: 초안은 버리고 다른 멤버가 저장한 최신 일정을 보여 줍니다. */
  function showLatestLoaded() {
    Alert.alert(
      '다른 멤버가 먼저 수정했어요',
      '최신 일정을 불러왔어요. 다시 수정해 주세요.',
    );
    stopEditing();
  }

  /**
   * 충돌 뒤 최신 일정을 못 받았을 때.
   * 고친 내용은 옛 version 이라 저장할 수 없으므로 그렇게 안내하고, 다시 불러오기만 제안합니다.
   * [닫기]를 누르면 고친 내용을 볼 수 있게 초안을 남깁니다.
   */
  function showReloadFailed(sessionId: number) {
    Alert.alert(
      '다른 멤버가 먼저 수정했어요',
      '최신 일정을 불러오지 못했어요. 지금 고친 내용은 저장할 수 없어요.',
      [
        { text: '닫기', style: 'cancel' },
        {
          text: '다시 불러오기',
          onPress: () => void handleReload(sessionId),
        },
      ],
    );
  }

  /**
   * 조회만 다시 합니다. sessionId 는 안내 창을 띄웠을 때의 수정 회차입니다.
   * 기다리는 사이 초안을 버렸거나 새로 수정을 시작했으면, 옛 조회 결과로는 아무것도 하지 않습니다.
   * (최신 목록을 받은 것이 지금 수정 중인 초안을 지울 이유는 아니므로)
   */
  async function handleReload(sessionId: number) {
    setReloadingSessionId(sessionId);
    let isLoaded: boolean;
    try {
      isLoaded = await refetchCourses();
    } finally {
      // 성공·실패와 관계없이 잠금을 풉니다.
      setReloadingSessionId(null);
    }
    if (!isCurrentEditSession(Number(tripId), sessionId)) return;
    if (isLoaded) {
      showLatestLoaded();
    } else {
      showReloadFailed(sessionId);
    }
  }

  /** 수정 목록의 한 줄: 구간 제목, 빈 구간 안내, 장소 카드 */
  function renderEditRow(row: EditRow) {
    if (row.type === 'HEADER') return <SectionHeader section={row.section} />;
    if (row.type === 'EMPTY') {
      return <AppText style={styles.emptySection}>장소가 없어요.</AppText>;
    }
    return (
      <CourseEditItem
        name={row.place.place.place_name}
        detail={row.place.place.detail}
        isDeleted={row.place.isDeleted}
        isDisabled={isBusy}
        onToggleDelete={() => toggleDeleted(row.key)}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.mapArea}>
        <PlaceMap
          places={mapPlaces}
          showRoute={selectedTab !== 'BOOKMARK'}
          // 칩 줄이 지도 위쪽을 덮으므로, 마커가 그 밑에 깔려 눌리지 않는 일이 없게 띄웁니다.
          // 수정 중에는 칩을 숨기므로 기본 거리를 씁니다.
          topInset={isEditing ? undefined : CHIP_ROW_HEIGHT + Spacing.lg}
          // 누른 마커는 노란색으로, 목록의 그 줄은 하늘색으로 강조합니다.
          selectedIds={pressedPlaceKey === null ? [] : [pressedPlaceKey]}
          onMarkerPress={setPressedPlaceKey}
        />
        {/* 수정 중에는 다른 날로 옮겨 가지 않도록 칩을 숨깁니다. (피그마 후보1) */}
        {!isEditing && (
          <View style={styles.chipOverlay}>
            <DayChipList
              courses={courses}
              selectedTab={selectedCourse?.day ?? 'BOOKMARK'}
              onSelect={handleSelectTab}
            />
          </View>
        )}
      </View>

      {/* 아래쪽만 안전 영역을 피합니다. (안드로이드 하단 바, 아이폰 홈 인디케이터) */}
      <SafeAreaView style={styles.panel} edges={['bottom']}>
        {selectedCourse === null ? (
          <BookmarkPanel
            rows={bookmarkRows}
            // 북마크 칩의 지도 마커 id 는 place_id 입니다.
            highlightedPlaceId={
              pressedPlaceKey === null ? null : Number(pressedPlaceKey)
            }
            isAddingPlace={isAddingPlace}
            onPressPlace={handlePressPlace}
            onAddPlace={setPickingPlace}
            onToggleBookmark={handleToggleBookmark}
            onPressAddPlace={handlePressAddPlace}
          />
        ) : !isEditing && selectedCourse.places.length === 0 ? (
          <>
            {/* [일정 추가]는 장소가 있는 일차와 같은 자리·같은 모양으로 둡니다. */}
            <PanelHeader title={`${selectedCourse.day}일차`}>
              <Link
                href={{
                  pathname: '/trips/[tripId]/course/add',
                  params: { tripId, day: String(selectedCourse.day) },
                }}
                asChild
              >
                <Button title="일정 추가" variant="secondary" />
              </Link>
            </PanelHeader>
            <View style={styles.panelBody}>
              <AppText style={styles.message}>추가된 장소가 없어요.</AppText>
            </View>
          </>
        ) : draft !== null ? (
          // 수정 모드: 제목 줄은 고정, 구간 제목까지 한 줄로 펼친 드래그 목록만 스크롤
          <>
            {/* [일정 추가]는 보기 모드에만 둡니다. 추가는 서버에 바로 담겨 version 이 오르므로,
                수정 중에 담으면 초안이 옛 version 이 되어 [완료]가 충돌로 거절되고 고친 내용이 사라집니다.
                (실시간 공동 편집(2-8)에서 수정 모드가 없어지면 이 구분도 없어집니다) */}
            <PanelHeader title={`${selectedCourse.day}일차`}>
              <Button
                title={getFinishTitle()}
                disabled={isBusy}
                onPress={handleFinishEditing}
              />
            </PanelHeader>
            <ReorderableList
              style={styles.list}
              data={toEditRows(draft.places)}
              keyExtractor={row => row.key}
              onReorder={({ from, to }) => movePlace(from, to)}
              dragEnabled={!isBusy}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => renderEditRow(item)}
            />
          </>
        ) : (
          // 보기 모드: 제목 줄은 고정, 아침·점심·저녁 구간과 장소 줄만 스크롤
          <>
            <PanelHeader title={`${selectedCourse.day}일차`}>
              <Link
                href={{
                  pathname: '/trips/[tripId]/course/add',
                  params: { tripId, day: String(selectedCourse.day) },
                }}
                asChild
              >
                <Button title="일정 추가" variant="secondary" />
              </Link>
              {isCoursesRefetchError && !isFetchingCourses ? (
                // 최신 코스를 받지 못했으면 수정 대신 다시 불러오기를 보입니다.
                <Button title="다시 불러오기" onPress={() => void refetch()} />
              ) : (
                <Button
                  title={isFetchingCourses ? '불러오는 중…' : '일정 수정'}
                  disabled={!canStartEditing}
                  onPress={() => handleStartEditing(selectedCourse)}
                />
              )}
            </PanelHeader>
            <SectionList
              style={styles.list}
              sections={sections}
              keyExtractor={row => row.key}
              stickySectionHeadersEnabled={false}
              contentContainerStyle={styles.listContent}
              renderSectionHeader={({ section }) => (
                <SectionHeader section={section.section} />
              )}
              renderSectionFooter={({ section }) =>
                section.data.length === 0 ? (
                  <AppText style={styles.emptySection}>장소가 없어요.</AppText>
                ) : null
              }
              renderItem={({ item }) =>
                item.order === null ? null : (
                  <CoursePlaceItem
                    order={item.order}
                    name={item.place.place_name}
                    detail={item.place.detail}
                    isHighlighted={item.key === pressedPlaceKey}
                    onPress={() => handlePressPlace(item.place.place_id)}
                  />
                )
              }
            />
          </>
        )}
      </SafeAreaView>

      {/* 같은 날 같은 장소를 여러 번 담을 수 있으므로 이미 담긴 일차도 고를 수 있습니다.
          북마크 줄에는 몇 일차인지 보이지 않으므로 이 창에서 "담김"으로 알려 줍니다. */}
      {pickingPlace !== null && (
        <DayPickerSheet
          placeName={pickingPlace.place_name}
          days={courses.map(course => course.day)}
          addedDays={getCourseDays(courses, pickingPlace.place_id)}
          onSubmit={day => handlePickDay(pickingPlace, day)}
          onClose={() => setPickingPlace(null)}
        />
      )}
    </View>
  );
}

/** 삭제 표시되지 않은 장소에만 1, 2, 3… 번호를 붙입니다. */
function numberPlaces(places: DraftPlace[]): PlaceRow[] {
  let order = 0;
  return places.map(place => {
    if (place.isDeleted) {
      return { ...place, order: null };
    }
    order += 1;
    return { ...place, order };
  });
}

type SectionHeaderProps = { section: CourseSection };

/** 구간 제목 한 줄: 아이콘, 이름, 가로선. 보기·수정 목록이 같이 씁니다. */
function SectionHeader({ section }: SectionHeaderProps) {
  const SectionIcon = SECTION_ICONS[section];
  return (
    <View style={styles.sectionHeader}>
      <SectionIcon size={FontSize.title} color={Colors.text} />
      <AppText style={styles.sectionTitle}>{SECTION_TITLES[section]}</AppText>
      <View style={styles.sectionLine} />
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
  panelBody: { paddingHorizontal: Spacing.md, gap: Spacing.md },
  // 제목 줄(PanelHeader) 아래 남은 공간만 스크롤됩니다.
  list: { flex: 1 },
  listContent: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.md },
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
