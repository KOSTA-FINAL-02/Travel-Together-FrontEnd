import {
  Link,
  router,
  useFocusEffect,
  useIsFocused,
  useLocalSearchParams,
} from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import {
  useCallback,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  type LayoutChangeEvent,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import ReorderableList from 'react-native-reorderable-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import {
  BookmarkPanel,
  type BookmarkRow,
} from '@/components/course/bookmark-panel';
import { CourseSkeleton } from '@/components/course/course-skeleton';
import { CoursePlaceItem } from '@/components/course/course-place-item';
import { PanelHeader } from '@/components/course/panel-header';
import { RegionButton } from '@/components/course/region-button';
import { RegionModal } from '@/components/course/region-modal';
import {
  CHIP_ROW_HEIGHT,
  type CourseTab,
  DayChipList,
} from '@/components/course/day-chip-list';
import { CourseSectionHeader } from '@/components/course-section-header';
import { DayPickerSheet } from '@/components/day-picker-sheet';
import { getDetailHeight } from '@/components/place/place-detail-sheet';
import {
  type MapFocus,
  type MapPlace,
  PlaceMap,
  type RoutePlace,
} from '@/components/place-map';
import { PEEK_HEIGHT, PlaceSearchSheet } from '@/components/place-search-sheet';
import { getCategoryLabel } from '@/constants/category';
import { MAX_PLACES_PER_DAY } from '@/constants/course';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useBookmarkRealtime } from '@/hooks/use-bookmark-realtime';
import {
  type CourseRow,
  getCourseDays,
  getCoursePlaceKey,
  getFullDays,
  getMoveTarget,
  isCourseFull,
  refetchCoursesOrAlert,
  toCourseRows,
  useAddCoursePlaces,
  useCourses,
  useDeleteCoursePlace,
  useIsUpdatingCourse,
  useMoveCoursePlace,
} from '@/hooks/use-course';
import { useCourseRealtime } from '@/hooks/use-course-realtime';
import { useBookmarks, useToggleBookmark } from '@/hooks/use-place';
import { usePlaceDetailSheet } from '@/hooks/use-place-detail-sheet';
import { useTrip } from '@/hooks/use-trip';
import { useAuthStore } from '@/stores/auth-store';
import type { Course, CoursePlace } from '@/types/course';
import type { TripPlaceSummary } from '@/types/place';
import type { GetTripResponse } from '@/types/trip';

/** 펼친 시트의 높이(위 탭을 뺀 이 화면의 높이 대비) */
const SHEET_HEIGHT_RATIO = 0.6;

export default function CourseScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const insets = useSafeAreaInsets();
  // 상세 시트를 끝까지 올려도 가리지 않을 화면 헤더의 높이
  const headerHeight = useHeaderHeight();
  const { height: windowHeight } = useWindowDimensions();
  const { openedPlaceId, openPlaceDetail, closePlaceDetail } =
    usePlaceDetailSheet();
  const [mapFocus, setMapFocus] = useState<MapFocus | null>(null);
  // 헤더와 위 탭을 뺀 이 화면의 높이. 그려진 뒤에 알 수 있어, 그 전에는 시트를 그리지 않습니다.
  const [screenHeight, setScreenHeight] = useState(0);
  // 목록이 바로 보이도록 펼친 채로 시작합니다. 칩을 바꿔도 접거나 펼친 상태는 그대로 둡니다.
  const [isSheetExpanded, setIsSheetExpanded] = useState(true);
  // 목록을 지도 끝까지 올린 상태. 일차 칩 줄은 남아 시트의 머리가 됩니다.
  const [isSheetFull, setIsSheetFull] = useState(false);
  // 시트가 올라가는 만큼(0~1) 칩 줄 뒤의 배경이 나타납니다.
  const [sheetFullProgress] = useState(() => new Animated.Value(0));
  const {
    data: courses,
    isPending,
    isFetching,
    refetch,
  } = useCourses(Number(tripId));
  const [selectedTab, setSelectedTab] = useState<CourseTab>(1);
  // 지도 마커나 장소 카드를 눌러 강조한 장소(카드·마커 키)
  const [pressedPlaceKey, setPressedPlaceKey] = useState<string | null>(null);
  // 휴지통을 한 번 눌러 [삭제] 버튼이 나온 카드. 한 번에 하나만 둡니다.
  const [deleteReadyKey, setDeleteReadyKey] = useState<string | null>(null);
  // 북마크는 장소 도메인 값입니다. 서버의 이 여행 북마크 목록을 씁니다.
  const {
    data: bookmarks,
    isLoading: isBookmarksLoading,
    isError: hasBookmarksError,
    refetch: refetchBookmarks,
  } = useBookmarks(Number(tripId));
  useBookmarkRealtime(Number(tripId));
  const { mutate: toggleBookmark } = useToggleBookmark(Number(tripId));
  // 북마크 칩을 보는 동안 핀을 눌러 북마크를 푼 장소. 실수로 눌러도 다시 누를 수 있게
  // 줄을 남겨 두고, 다른 칩으로 옮겨 가면 비웁니다. (서버 목록에서는 빠지므로 장소를 들고 있습니다)
  const [unpinnedPlaces, setUnpinnedPlaces] = useState<TripPlaceSummary[]>([]);
  // 북마크 줄의 [일정 추가]를 눌러 담을 일차를 고르는 중인 장소
  const [pickingPlace, setPickingPlace] = useState<TripPlaceSummary | null>(
    null,
  );
  const { mutate: addCoursePlaces } = useAddCoursePlaces(Number(tripId));
  const deleteMutation = useDeleteCoursePlace(Number(tripId));
  const moveMutation = useMoveCoursePlace(Number(tripId));
  // 이 여행의 코스를 바꾸는 중(다른 화면의 담기 포함)이면 다른 동작을 막습니다.
  // 응답을 받기 전에 옛 목록을 보고 다음 동작을 보내지 않게 합니다.
  const isUpdating = useIsUpdatingCourse(Number(tripId));
  // 놓은 자리가 순서를 바꾸지 않을 때(예: 아침 1번째를 아침 제목 위에 놓음) 목록을 원래대로 다시 그리는 번호.
  // 드래그 목록은 놓은 모양을 그대로 둔 채 새 data 를 기다리므로, 보낼 것이 없어도 한 번 다시 그려야 합니다.
  const [dropResetCount, resetDrop] = useReducer(
    (count: number) => count + 1,
    0,
  );
  // 끌기를 시작한 일차와 그때의 장소 목록. 놓을 때 이 값으로 옮길 장소와 자리를 계산합니다.
  // 끄는 중이나 손을 뗀 직후(카드가 제자리로 미끄러지는 동안)에 칩으로 일차를 바꿔도
  // 다른 일차의 장소를 옮기지 않게 합니다. 화면 표시에는 쓰지 않으므로 ref 에 둡니다.
  const dragStartRef = useRef<{
    courseId: number;
    places: CoursePlace[];
  } | null>(null);
  // 끄는 동안(손을 뗀 뒤 카드가 자리 잡을 때까지) 그 일차 목록을 화면에 고정합니다.
  // 실시간으로 다른 멤버의 변경이 들어와 목록이 바뀌면, 드래그 목록의 줄 번호가 어긋나
  // 엉뚱한 자리로 옮기거나 카드가 튈 수 있기 때문입니다. 캐시는 그대로 받고, 놓은 뒤 최신 목록을 그립니다.
  const [draggingCourse, setDraggingCourse] = useState<{
    courseId: number;
    places: CoursePlace[];
  } | null>(null);

  // 지역 창에서 [나중에 고르기]를 누른 여행. 여행방에 새로 들어올 때마다 비어 있어, 지역이 없으면 창이 다시 뜹니다.
  const [postponedTripId, setPostponedTripId] = useState<string | null>(null);
  const { data: trip, refetch: refetchTrip } = useTrip(tripId);
  const memberId = useAuthStore(state => state.memberId);
  // 다른 탭이나 위에 열린 화면을 보는 동안에는 창을 띄우지 않습니다.
  const isFocused = useIsFocused();
  const isRegionNeeded = trip !== undefined && needsRegion(trip, memberId);
  const isRegionPostponed = postponedTripId === tripId;

  // 코스 탭을 보는 동안 다른 멤버의 변경을 실시간으로 받습니다.
  useCourseRealtime(Number(tripId));

  // 다른 화면·탭으로 가면 [삭제] 버튼을 접습니다. 돌아왔을 때 남아 있다가 실수로 눌리지 않게.
  // 훅이라 아래의 조기 return 보다 위에 둡니다.
  useFocusEffect(useCallback(() => () => setDeleteReadyKey(null), []));

  // 고른 일차가 없으면 첫 일차를 보여 줍니다. 코스를 아직 받지 못했거나 일차가 없으면 null 입니다.
  const selectedCourse =
    selectedTab === 'BOOKMARK' || courses === undefined
      ? null
      : (courses.find(course => course.day === selectedTab) ??
        courses[0] ??
        null);

  /** 고른 일차의 장소들. 그 일차에 보낸 삭제·옮기기를 기다리는 중이면 그 결과를 미리 반영합니다. */
  function getShownPlaces(course: Course): CoursePlace[] {
    const deleting = deleteMutation.isPending ? deleteMutation.variables : null;
    if (deleting?.courseId === course.course_id) {
      return course.places.filter(
        item => item.course_place_id !== deleting.coursePlaceId,
      );
    }
    const moving = moveMutation.isPending ? moveMutation.variables : null;
    if (moving?.courseId === course.course_id) return moving.preview;
    return course.places;
  }

  // 응답을 기다리는 동안에는 보낸 동작의 결과를 미리 보여 줍니다. (캐시는 서버 값 그대로)
  // 실패하면 미리 보기가 사라지고 서버 목록으로 돌아갑니다.
  const isDraggingSelected =
    draggingCourse !== null &&
    draggingCourse.courseId === selectedCourse?.course_id;
  const places =
    selectedCourse === null
      ? []
      : isDraggingSelected
        ? draggingCourse.places
        : getShownPlaces(selectedCourse);

  // 지금 화면에 보이는 일차와 목록. 끌기를 시작할 때 handleDragStart 가 읽습니다.
  // 드래그 목록은 카드에 한 렌더 전의 콜백을 넘기므로, 콜백이 places 를 직접 쓰면
  // 다른 멤버의 변경을 받은 뒤 손잡이를 눌렀을 때 바뀌기 전 목록이 화면에 고정됩니다.
  const shownCourseRef = useRef<{
    courseId: number;
    places: CoursePlace[];
  } | null>(null);
  useLayoutEffect(() => {
    shownCourseRef.current =
      selectedCourse === null
        ? null
        : { courseId: selectedCourse.course_id, places };
  });

  if (isPending) {
    return <CourseSkeleton />;
  }

  // 처음 불러오기에 실패해 보여 줄 데이터가 없을 때만 에러 화면을 띄웁니다.
  // 이미 받은 목록이 있으면 다시 조회에 실패해도 그 목록을 계속 보여 줍니다.
  if (courses === undefined) {
    return (
      <View style={styles.center}>
        <AppText style={styles.message}>코스를 불러오지 못했어요.</AppText>
        <Button
          title="다시 시도"
          onPress={() => {
            void refetch();
            // 함께 실패한 여행 정보도 다시 받습니다. 없으면 방장인지 몰라 지역 창을 띄우지 못합니다.
            if (trip === undefined) void refetchTrip();
          }}
        />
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

  const rows = toCourseRows(places);
  const lastPlaceKey =
    places.length === 0 ? null : getCoursePlaceKey(places[places.length - 1]);
  const bookmarkedPlaces: TripPlaceSummary[] = (bookmarks ?? []).map(
    bookmark => ({ ...bookmark, is_bookmarked: true }),
  );
  const bookmarkRows: BookmarkRow[] = [
    ...bookmarkedPlaces,
    ...unpinnedPlaces
      .filter(
        place =>
          !bookmarkedPlaces.some(item => item.place_id === place.place_id),
      )
      .map(place => ({ ...place, is_bookmarked: false })),
  ].map(place => ({ place, days: getCourseDays(courses, place.place_id) }));
  // 일차 탭의 지도는 장소를 번호 순서대로 경로 선으로 잇습니다.
  const courseMapPlaces: RoutePlace[] = places.map((place, index) => ({
    id: getCoursePlaceKey(place),
    order: index + 1,
    latitude: place.place.y,
    longitude: place.place.x,
  }));
  // 북마크 탭의 지도는 북마크 장소를 번호·경로 없이 마커만 그립니다.
  const bookmarkMapPlaces: MapPlace[] = bookmarkRows.map(({ place }) => ({
    id: String(place.place_id),
    latitude: place.y,
    longitude: place.x,
    name: place.place_name,
    // 북마크를 푼 장소는 줄처럼 마커도 남기되 회색으로 구분합니다.
    isMuted: !place.is_bookmarked,
  }));

  // 북마크 탭에서 보고 있는 장소. 아직 누르거나 스크롤하지 않았으면 목록의 첫 장소입니다.
  const bookmarkFocusKey = pressedPlaceKey ?? bookmarkMapPlaces[0]?.id ?? null;
  const highlightedKey =
    selectedTab === 'BOOKMARK' ? bookmarkFocusKey : pressedPlaceKey;

  const sheetHeight = Math.round(screenHeight * SHEET_HEIGHT_RATIO);
  // 시트가 지도 아래쪽을 덮는 높이. 끄는 동안에는 그대로 있다가 손을 떼면 바뀝니다.
  const coveredBottom = isSheetExpanded
    ? sheetHeight
    : PEEK_HEIGHT + insets.bottom;

  function handleLayout(event: LayoutChangeEvent) {
    const { height } = event.nativeEvent.layout;
    // 다른 탭에 가려져 0으로 재어질 때는 무시합니다. 0이 되면 지도가 사라졌다가 처음부터 다시 열립니다.
    if (height > 0) setScreenHeight(height);
  }

  function handleSelectTab(tab: CourseTab) {
    setSelectedTab(tab);
    // 다른 날의 장소가 강조된 채로 남지 않게 지웁니다.
    setPressedPlaceKey(null);
    setDeleteReadyKey(null);
    closePlaceDetail();
    setMapFocus(null);
    // 북마크를 푼 장소는 다음에 북마크 칩을 고를 때 목록에서 빠집니다.
    setUnpinnedPlaces([]);
    // 끄는 중에 다른 칩으로 바꾸면(특히 북마크 칩은 드래그 목록이 사라짐) 라이브러리가 놓았다는 신호를
    // 주지 않아 고정이 남을 수 있어 여기서 풉니다. 일차가 바뀌면 원래도 옮기기를 보내지 않으므로 결과는 같습니다.
    // 같은 칩을 다시 누른 것은 일차가 그대로라, 놓은 직후의 옮기기가 보내지도록 건드리지 않습니다.
    if (tab !== selectedTab) {
      dragStartRef.current = null;
      setDraggingCourse(null);
    }
  }

  function handleMarkerPress(key: string) {
    setPressedPlaceKey(key);
    setDeleteReadyKey(null);
    // 상세를 보는 중이면 누른 마커의 장소로 바꿉니다.
    if (openedPlaceId === null) return;
    if (selectedTab === 'BOOKMARK') {
      openPlace(Number(key), true, key);
      return;
    }
    const place = places.find(item => getCoursePlaceKey(item) === key);
    if (place !== undefined) openPlace(place.place.place_id, false, key);
  }

  /** 북마크 목록을 스크롤하면 맨 위 장소의 마커를 지도 가운데로 옮깁니다. 확대 단계는 그대로 둡니다. */
  function handleScrollToBookmark(placeId: number) {
    setPressedPlaceKey(String(placeId));
    setMapFocus({
      id: String(placeId),
      offsetY: (sheetHeight - CHIP_ROW_HEIGHT) / 2,
      isZoomKept: true,
    });
  }

  function handleToggleBookmark(placeId: number) {
    const place = bookmarkRows.find(
      row => row.place.place_id === placeId,
    )?.place;
    if (place === undefined) return;
    if (place.is_bookmarked) {
      // 해제→재등록→해제를 되풀이해도 같은 장소는 한 번만 보관합니다.
      setUnpinnedPlaces(current => [
        ...current.filter(item => item.place_id !== placeId),
        place,
      ]);
    }
    toggleBookmark({ placeId, isBookmarked: place.is_bookmarked });
  }

  /**
   * 북마크 제목 줄의 [장소 추가]: 일차 없이 장소 찾기 화면으로 갑니다.
   * 그 화면에서는 북마크만 하고, 일차에 담기는 북마크 줄의 [일정 추가]로 합니다.
   */
  function handlePressAddPlace() {
    router.push({ pathname: '/trips/[tripId]/course/add', params: { tripId } });
  }

  /** 일차 고르기 창의 [담기]: 그 일차 저녁 맨 끝에 추가합니다. */
  function handlePickDay(place: TripPlaceSummary, day: number) {
    setPickingPlace(null);
    const course = courses?.find(item => item.day === day);
    // 다른 동작을 처리하는 중이면 담지 않습니다. (두 번 담기·옛 목록 기준 동작 방지)
    // 꽉 찬 일차는 창에서 고를 수 없지만, 창을 연 사이 꽉 찼을 수 있어 한 번 더 확인합니다.
    if (course === undefined || isUpdating || isCourseFull(course)) return;
    // 실패 안내는 훅이 띄웁니다(화면을 떠나도 뜨도록).
    addCoursePlaces({
      courseId: course.course_id,
      placeIds: [place.place_id],
      day,
      placeNames: [place.place_name],
    });
  }

  /** 북마크 줄의 [일정 추가]: 일차 고르기 창을 열고, 최신 일정을 받아 "가득" 표시를 맞춥니다. */
  function handleOpenDayPicker(place: TripPlaceSummary) {
    setPickingPlace(place);
    // 실패하면 안내합니다("가득"이 옛 값일 수 있음을 알 수 있게).
    void refetchCoursesOrAlert(refetch);
  }

  /** 장소 상세 열기. 북마크에서 열면 상세에 [일정 추가](일차 고르기)가 있고, 일차에서 열면 없습니다. */
  function openPlace(
    placeId: number,
    isFromBookmark: boolean,
    markerKey: string,
  ) {
    openPlaceDetail(
      {
        placeId: String(placeId),
        tripId,
        ...(isFromBookmark && { from: 'bookmark' }),
      },
      { startHeight: coveredBottom, headerHeight },
    );
    // 끝까지 올린 목록에서 열면, 지도에서 그 장소를 볼 수 있게 목록을 내려 둡니다.
    setIsSheetFull(false);
    setPressedPlaceKey(markerKey);
    // 상세 시트와 위의 칩 줄 사이에 그 장소를 둡니다.
    setMapFocus({
      id: markerKey,
      // 상세를 닫으면 보던 지도로 돌아갑니다.
      isTemporary: true,
      offsetY:
        (getDetailHeight(coveredBottom, windowHeight) - CHIP_ROW_HEIGHT) / 2,
    });
  }

  /** 카드 짧게 누르기: 지도에서 그 장소를 강조합니다. (마커를 누르면 카드가 강조되는 것의 반대) */
  function handlePressCard(key: string) {
    setPressedPlaceKey(key);
    setDeleteReadyKey(null);
  }

  /** 휴지통: 그 카드만 [삭제] 버튼으로 바꿉니다. 다른 카드의 [삭제]는 접힙니다. */
  function handlePressTrash(key: string) {
    setDeleteReadyKey(key);
  }

  /** [삭제]: 바로 삭제를 보냅니다. */
  function handleConfirmDelete(course: Course, coursePlace: CoursePlace) {
    setDeleteReadyKey(null);
    if (isUpdating) return;
    // 실패 안내는 훅이 띄웁니다(화면을 떠나도 뜨도록).
    deleteMutation.mutate({
      courseId: course.course_id,
      coursePlaceId: coursePlace.course_place_id,
      day: course.day,
      placeName: coursePlace.place.place_name,
    });
  }

  /**
   * 끌기가 시작됐을 때(라이브러리가 받아들인 때만): 지금 보는 일차와 목록을 기억하고 [삭제] 버튼을 접습니다.
   * 제자리에 놓으면 onReorder 가 불리지 않아 기록이 남지만, 다음 onReorder 는 반드시
   * 받아들여진 새 끌기 뒤에만 오고 그때 기록을 덮어쓰므로 남은 기록이 쓰이지 않습니다.
   */
  function handleDragStart() {
    // 이 함수는 한 렌더 전의 것일 수 있어, selectedCourse·places 대신 ref 를 읽습니다.
    const dragStart = shownCourseRef.current;
    if (dragStart === null) return;
    dragStartRef.current = dragStart;
    setDraggingCourse(dragStart);
    setDeleteReadyKey(null);
  }

  /**
   * 손을 뗐을 때: 순서가 바뀌지 않았으면 onReorder 가 불리지 않으므로 여기서 목록 고정을 풉니다.
   * 순서가 바뀌었으면 카드가 자리 잡은 뒤 불리는 handleReorder 가 풉니다.
   */
  function handleDragEnd(from: number, to: number) {
    if (from === to) setDraggingCourse(null);
  }

  /**
   * 드래그로 놓았을 때: 놓은 자리(구간·순번)로 바로 옮기기를 보냅니다.
   * 제자리이거나, 끄는 사이 일차를 바꿨으면 보내지 않고 목록을 원래대로 그립니다.
   * (from·to 는 끌기 시작한 일차의 목록 기준이라, 다른 일차를 보는 중이면 놓은 자리를 알 수 없습니다)
   */
  function handleReorder(from: number, to: number) {
    const dragStart = dragStartRef.current;
    dragStartRef.current = null;
    // 고정을 풉니다. 보내면 같은 화면 그리기에서 요청 중 미리 보기가 이어받습니다.
    setDraggingCourse(null);
    const isSameCourse =
      dragStart !== null && dragStart.courseId === selectedCourse?.course_id;
    const target =
      isUpdating || !isSameCourse || dragStart === null
        ? null
        : getMoveTarget(dragStart.places, from, to);
    const movingPlace = dragStart?.places.find(
      item => item.course_place_id === target?.coursePlaceId,
    );
    if (
      dragStart === null ||
      target === null ||
      selectedCourse === null ||
      movingPlace === undefined
    ) {
      resetDrop();
      return;
    }
    // 실패 안내는 훅이 띄웁니다(화면을 떠나도 뜨도록).
    moveMutation.mutate({
      courseId: dragStart.courseId,
      ...target,
      day: selectedCourse.day,
      placeName: movingPlace.place.place_name,
    });
  }

  /** 일차 목록의 한 줄: 구간 제목, 빈 구간 안내, 장소 카드 */
  function renderRow(course: Course, row: CourseRow) {
    if (row.type === 'HEADER')
      return <CourseSectionHeader section={row.section} />;
    if (row.type === 'EMPTY') {
      return <AppText style={styles.emptySection}>장소가 없어요.</AppText>;
    }
    const { place } = row;
    return (
      <CoursePlaceItem
        order={places.indexOf(place) + 1}
        name={place.place.place_name}
        categoryLabel={getCategoryLabel(place.place.category_name)}
        isHighlighted={row.key === pressedPlaceKey}
        isDeleteReady={row.key === deleteReadyKey}
        isDisabled={isUpdating}
        hasConnector={row.key !== lastPlaceKey}
        onPress={() => handlePressCard(row.key)}
        onLongPress={() => {
          setDeleteReadyKey(null);
          openPlace(place.place.place_id, false, row.key);
        }}
        onPressTrash={() => handlePressTrash(row.key)}
        onConfirmDelete={() => handleConfirmDelete(course, place)}
      />
    );
  }

  return (
    <View
      // 위의 불러오는 중 화면과 다른 요소로 구분합니다. key 가 없으면 React 가 그 View 를 그대로 이어 써서
      // 크기가 바뀌지 않았다고 보고 onLayout 이 불리지 않아, 지도와 시트가 나타나지 않습니다.
      key="course"
      style={styles.screen}
      onLayout={handleLayout}
    >
      {screenHeight > 0 && (
        <PlaceMap
          // 일차 탭은 번호·경로 선으로, 북마크 탭은 선 없이 마커만 그립니다.
          routePlaces={selectedTab === 'BOOKMARK' ? undefined : courseMapPlaces}
          places={selectedTab === 'BOOKMARK' ? bookmarkMapPlaces : undefined}
          // 북마크는 일정 추가 화면처럼 모두 보이게 줄이지 않고 첫 장소를 확대해 보여 줍니다.
          // 일차 탭은 그 일차의 경로가 다 보이게 맞춥니다.
          fitPlaces={
            selectedTab === 'BOOKMARK'
              ? bookmarkMapPlaces.slice(0, 1)
              : undefined
          }
          fitKey={selectedTab === 'BOOKMARK' ? 'BOOKMARK' : undefined}
          isClustered={selectedTab === 'BOOKMARK'}
          // 위쪽은 칩 줄이, 아래쪽은 시트가 덮으므로 그 사이의 보이는 지도에 맞춥니다.
          topInset={CHIP_ROW_HEIGHT + Spacing.lg}
          // 시트를 접고 펴도 지도가 움직이지 않게, 늘 펼친 시트 기준으로 가운데를 잡습니다.
          bottomInset={sheetHeight + Spacing.lg}
          isCenterFixed
          coveredBottom={coveredBottom}
          // 상세용으로 옮긴 것(isTemporary)은 상세를 닫으면 null 을 넘겨 되돌립니다.
          focus={
            openedPlaceId === null && mapFocus?.isTemporary ? null : mapFocus
          }
          // 누른 마커는 노란색으로, 목록의 그 카드는 하늘색으로 강조합니다.
          selectedIds={highlightedKey === null ? [] : [highlightedKey]}
          onMarkerPress={handleMarkerPress}
        />
      )}
      {/* 시트를 끝까지 올릴수록 지도를 덮어, 칩 줄과 시트가 한 화면처럼 보입니다. */}
      <Animated.View
        style={[styles.sheetBackdrop, { opacity: sheetFullProgress }]}
        // 다 덮인 동안에는 보이지 않는 지도가 움직이지 않게 막습니다.
        pointerEvents={isSheetFull ? 'auto' : 'none'}
      />
      <View style={styles.chipOverlay}>
        <DayChipList
          courses={courses}
          selectedTab={selectedCourse?.day ?? 'BOOKMARK'}
          onSelect={handleSelectTab}
        />
      </View>
      {isRegionNeeded && isRegionPostponed && (
        <View
          style={[styles.regionOverlay, { bottom: coveredBottom + Spacing.md }]}
        >
          <RegionButton onPress={() => setPostponedTripId(null)} />
        </View>
      )}

      {screenHeight > 0 && (
        <PlaceSearchSheet
          isHidden={openedPlaceId !== null}
          expandedHeight={sheetHeight}
          // 안드로이드 하단 바, 아이폰 홈 인디케이터
          bottomInset={insets.bottom}
          isExpanded={isSheetExpanded}
          onExpandedChange={setIsSheetExpanded}
          // 칩 줄 바로 아래까지 올라갑니다.
          fullHeight={screenHeight - CHIP_ROW_HEIGHT - Spacing.xs}
          isFull={isSheetFull}
          onFullChange={setIsSheetFull}
          fullProgress={sheetFullProgress}
          header={
            selectedCourse === null ? (
              <PanelHeader title="북마크">
                <Button
                  title="장소 추가"
                  size="sm"
                  onPress={handlePressAddPlace}
                />
              </PanelHeader>
            ) : (
              <PanelHeader title={`${selectedCourse.day}일차`}>
                {/* 꽉 찬 일차는 더 담을 수 없어 버튼을 막고, 아래에 이유를 적습니다. */}
                {isCourseFull(selectedCourse) ? (
                  <Button title="일정 추가" size="sm" disabled />
                ) : (
                  <Link
                    href={{
                      pathname: '/trips/[tripId]/course/add',
                      params: { tripId, day: String(selectedCourse.day) },
                    }}
                    asChild
                  >
                    <Button title="일정 추가" size="sm" />
                  </Link>
                )}
              </PanelHeader>
            )
          }
        >
          {selectedCourse === null ? (
            <BookmarkPanel
              rows={bookmarkRows}
              isLoading={isBookmarksLoading}
              hasError={hasBookmarksError}
              onRetry={() => void refetchBookmarks()}
              // 북마크 칩의 지도 마커 id 는 place_id 입니다.
              highlightedPlaceId={
                bookmarkFocusKey === null ? null : Number(bookmarkFocusKey)
              }
              onScrollToPlace={handleScrollToBookmark}
              isUpdatingCourse={isUpdating}
              onPressPlace={placeId =>
                openPlace(placeId, true, String(placeId))
              }
              onAddPlace={handleOpenDayPicker}
              onToggleBookmark={handleToggleBookmark}
            />
          ) : (
            // 구간 제목까지 한 줄로 펼친 드래그 목록만 스크롤됩니다.
            <>
              {isCourseFull(selectedCourse) && (
                // 다른 멤버가 장소를 빼도 이 화면은 다시 받지 않으므로, 버튼이 막힌 동안 다시 받을 길을 둡니다.
                <View style={styles.limitRow}>
                  <AppText style={styles.limitHint}>
                    하루에 {MAX_PLACES_PER_DAY}곳까지 담을 수 있어요.
                  </AppText>
                  <Button
                    title={isFetching ? '불러오는 중…' : '다시 불러오기'}
                    size="sm"
                    variant="secondary"
                    disabled={isFetching}
                    onPress={() => void refetchCoursesOrAlert(refetch)}
                  />
                </View>
              )}
              {places.length === 0 ? (
                <View style={styles.panelBody}>
                  <AppText style={styles.message}>
                    아직 담은 장소가 없어요.
                  </AppText>
                </View>
              ) : (
                <ReorderableList
                  style={styles.list}
                  data={rows}
                  keyExtractor={row => row.key}
                  // 바뀌면 줄을 다시 그립니다(보낼 것이 없는 드롭 뒤 원래 자리로 되돌리기).
                  extraData={dropResetCount}
                  onReorder={({ from, to }) => handleReorder(from, to)}
                  // 라이브러리가 끌기를 받아들였을 때만 불립니다(화면 스레드의 worklet).
                  // 직전 카드가 제자리로 돌아가는 동안 손잡이를 눌러도 불리지 않습니다.
                  onDragStart={() => {
                    'worklet';
                    scheduleOnRN(handleDragStart);
                  }}
                  onDragEnd={({ from, to }) => {
                    'worklet';
                    scheduleOnRN(handleDragEnd, from, to);
                  }}
                  dragEnabled={!isUpdating}
                  // 끌고 있는 카드를 알려 줘야 그 카드의 점선을 숨길 수 있습니다(useIsActive).
                  shouldUpdateActiveItem
                  // 스크롤하면 [삭제] 버튼을 접습니다.
                  onScrollBeginDrag={() => setDeleteReadyKey(null)}
                  contentContainerStyle={styles.listContent}
                  renderItem={({ item }) => renderRow(selectedCourse, item)}
                  ListFooterComponent={
                    <AppText style={styles.hint}>
                      길게 누르면 장소 정보를 볼 수 있어요.
                    </AppText>
                  }
                />
              )}
            </>
          )}
        </PlaceSearchSheet>
      )}

      {/* 같은 날 같은 장소를 여러 번 담을 수 있으므로 이미 담긴 일차도 고를 수 있습니다.
          북마크 줄에는 몇 일차인지 보이지 않으므로 이 창에서 "담김"으로 알려 줍니다. */}
      {pickingPlace !== null && (
        <DayPickerSheet
          placeName={pickingPlace.place_name}
          days={courses}
          addedDays={getCourseDays(courses, pickingPlace.place_id)}
          fullDays={getFullDays(courses)}
          onSubmit={day => handlePickDay(pickingPlace, day)}
          onClose={() => setPickingPlace(null)}
        />
      )}

      {isRegionNeeded && isFocused && !isRegionPostponed && (
        <RegionModal
          tripId={tripId}
          onPostpone={() => setPostponedTripId(tripId)}
        />
      )}
    </View>
  );
}

/** 이 사람이 여행 지역을 정해야 하는지: 방장이고, 아직 지역이 없고, 끝나지 않은 여행일 때 */
function needsRegion(trip: GetTripResponse, memberId: number | null) {
  const isHost = trip.trip_members.some(
    member => member.member_id === memberId && member.role === 'HOST',
  );
  return isHost && trip.region_id === null && trip.status !== 'COMPLETED';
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
  sheetBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: Colors.surface,
  },
  chipOverlay: {
    position: 'absolute',
    // 지도 맨 위의 네이버 로고(높이 10)를 가리지 않게 띄웁니다. CHIP_ROW_HEIGHT 의 위 여백과 같은 값입니다.
    top: Spacing.sm,
    left: 0,
    right: 0,
  },
  regionOverlay: { position: 'absolute', right: Spacing.md },
  panelBody: { paddingHorizontal: Spacing.md, gap: Spacing.md },
  // 제목 줄(PanelHeader) 아래 남은 공간만 스크롤됩니다.
  list: { flex: 1 },
  listContent: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.md },
  hint: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingTop: Spacing.md,
  },
  limitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  limitHint: { flex: 1, fontSize: FontSize.sm, color: Colors.textSecondary },
  emptySection: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    paddingVertical: Spacing.sm,
    paddingLeft: Spacing.sm,
  },
});
