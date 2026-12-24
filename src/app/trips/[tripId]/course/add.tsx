import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { Search } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  type FlatListProps,
  Pressable,
  StyleSheet,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { AddPlaceItem } from '@/components/course/add-place-item';
import { getDetailHeight } from '@/components/place/place-detail-sheet';
import {
  PlaceCategoryChips,
  type PlaceCategoryFilter,
} from '@/components/place-category-chips';
import {
  type MapFocus,
  type MapPlace,
  PlaceMap,
  type RoutePlace,
} from '@/components/place-map';
import {
  PEEK_HEIGHT_WITH_LINE,
  PlaceSearchSheet,
} from '@/components/place-search-sheet';
import { PLACE_CATEGORIES } from '@/constants/place-category';
import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';
import { useBookmarkRealtime } from '@/hooks/use-bookmark-realtime';
import {
  alertSelectionLimit,
  getAddablePlaceCount,
  getCourseDays,
  refetchCoursesOrAlert,
  useAddCoursePlaces,
  useCourses,
  useIsAddingCoursePlaces,
  useIsUpdatingCourse,
} from '@/hooks/use-course';
import { MAX_PLACES_PER_ADD } from '@/constants/course';
import {
  useBookmarks,
  usePlaceDetail,
  useToggleBookmark,
  useToggledBookmarkIds,
  useTripPlaces,
} from '@/hooks/use-place';
import { usePlaceDetailSheet } from '@/hooks/use-place-detail-sheet';
import { useTrip } from '@/hooks/use-trip';
import {
  createSelectionId,
  getSelection,
  useCourseAddStore,
} from '@/stores/course-add-store';
import type { PlaceSummary, TripPlaceSummary } from '@/types/place';

/** 펼친 바텀시트의 높이(화면 높이 대비) */
const SHEET_HEIGHT_RATIO = 0.45;
/** 지도 위쪽을 덮는 검색창과 카테고리 칩의 높이. 마커가 그 밑에 깔리지 않게 띄웁니다. */
const SEARCH_AREA_HEIGHT = 120;

/** 칸이 아직 없을 때(첫 화면 그리기) 쓰는 빈 목록. 매번 새 배열을 만들면 다시 그리기가 반복됩니다. */
const NO_SELECTION: number[] = [];
/** 지도에서 코스 마커(경로 층)의 id 앞에 붙이는 글자. 검색 결과 마커 id(place_id)와 구분합니다. */
const COURSE_MARKER_PREFIX = 'course-';
/** 목록을 스크롤할 때 줄이 이만큼 보여야 맨 위 장소로 칩니다. */
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };
/** 아직 못 받았을 때 쓰는 빈 목록 */
const NO_PLACES: TripPlaceSummary[] = [];

export default function CourseAddScreen() {
  // day 는 일차를 고르고 들어온 경우에만 있습니다. 그때는 장소를 여러 개 골라 그 일차에 한 번에 담습니다.
  // 없으면(북마크의 [장소 추가]) 장소를 찾아 북마크만 하는 화면이 되고, 일차에 담기는 북마크 화면에서 합니다.
  const { tripId, day } = useLocalSearchParams<{
    tripId: string;
    day?: string;
  }>();
  const isSelectable = day !== undefined;
  const insets = useSafeAreaInsets();
  // 상세 시트를 끝까지 올려도 가리지 않을 화면 헤더의 높이
  const headerHeight = useHeaderHeight();
  const { height: windowHeight } = useWindowDimensions();
  const sheetHeight =
    Math.round(windowHeight * SHEET_HEIGHT_RATIO) + insets.bottom;
  // 목록이 바로 보이도록 펼친 채로 시작합니다.
  const [isSheetExpanded, setIsSheetExpanded] = useState(true);
  // 시트가 지도 아래쪽을 덮는 높이. 끄는 동안에는 그대로 있다가 손을 떼면 바뀝니다.
  const coveredBottom = isSheetExpanded
    ? sheetHeight
    : PEEK_HEIGHT_WITH_LINE + insets.bottom;
  const { mutate: toggleBookmark } = useToggleBookmark(Number(tripId));
  // 목록 맨 위에 둘 장소와, 여행 지역이 없을 때 지도에 함께 보여 줄 곳(담긴 장소)을 정하는 데 씁니다.
  const {
    data: bookmarks,
    isLoading: isBookmarksLoading,
    isFetching: isFetchingBookmarks,
  } = useBookmarks(Number(tripId));
  useBookmarkRealtime(Number(tripId));
  const toggledIds = useToggledBookmarkIds(Number(tripId));
  // 담긴 일차 배지와 담을 일차(course_id)는 코스 데이터에서 가져옵니다.
  const {
    data: courses,
    isError: hasCoursesError,
    isFetching: isFetchingCourses,
    refetch: refetchCourses,
  } = useCourses(Number(tripId));
  const course = courses?.find(item => item.day === Number(day));
  // 이 일차에 한 번에 더 담을 수 있는 수: min(10, 20 − 담긴 수). 코스를 아직 모르면 한 번 상한만 적용합니다.
  // (서버가 하루 상한을 다시 확인합니다)
  const addableCount =
    course === undefined ? MAX_PLACES_PER_ADD : getAddablePlaceCount(course);
  const { mutate: addCoursePlaces, isSuccess: hasAdded } = useAddCoursePlaces(
    Number(tripId),
  );
  // 담는 중('담는 중…' 글자, 장소 줄 막기)
  const isAdding = useIsAddingCoursePlaces(Number(tripId));
  // 이 여행의 코스를 바꾸는 중(다른 화면의 삭제·옮기기 포함)이면 담기를 막습니다.
  const isUpdating = useIsUpdatingCourse(Number(tripId));
  const [keyword, setKeyword] = useState('');
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [filter, setFilter] = useState<PlaceCategoryFilter>(null);
  // 여행 지역이 있으면 그 지역의 장소만, 없으면 모든 지역의 장소를 찾습니다.
  const {
    data: trip,
    isError: hasTripError,
    isFetching: isFetchingTrip,
    refetch: refetchTrip,
  } = useTrip(tripId);
  // 검색어·카테고리·지역은 서버가 거릅니다.
  const {
    data: places = NO_PLACES,
    isPending: isPlacesPending,
    isError: hasPlacesError,
    isFetching: isFetchingPlaces,
    refetch: refetchPlaces,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    isRefetchError,
    isPlaceholderData,
  } = useTripPlaces(Number(tripId), {
    keyword: searchedKeyword,
    categoryId: getCategoryId(filter),
    regionId: trip?.region_id,
  });
  // 여행 정보를 못 받으면 지역을 몰라 장소도 조회하지 않으므로, 여행 정보부터 다시 받게 합니다.
  const isTripMissing = trip === undefined && hasTripError;
  const isRetrying = isTripMissing ? isFetchingTrip : isFetchingPlaces;
  // 고른 장소들(고른 순서대로 담깁니다). 검색어·필터를 바꿔도 유지합니다.
  // 이 화면에서 연 장소 상세의 [선택하기]도 같은 목록을 바꾸므로 store 의 이 화면 칸에 둡니다.
  const [selectionId] = useState(createSelectionId);
  const selectedPlaceIds =
    useCourseAddStore(state => getSelection(state.selections, selectionId)) ??
    NO_SELECTION;
  // 고른 장소의 정보. 검색어·필터를 바꾸면 places 에서 빠지므로 따로 보관합니다.
  // (이름은 실패 안내에 고른 장소를 모두 적는 데, 지역은 여행 지역이 정해졌을 때 비교하는 데,
  // 나머지는 목록에 없는 장소를 지도에서 골랐을 때 줄을 그리는 데 씁니다)
  const [knownPlaces, setKnownPlaces] = useState<Record<number, PlaceSummary>>(
    {},
  );
  // 목록에 없는 담긴 장소는 코스 응답에 지역·주소가 없으므로, 연 장소의 상세에서 알아냅니다.
  // (장소 상세 화면과 같은 조회라 요청이 늘지 않습니다)
  const [openedPlaceId, setOpenedPlaceId] = useState<number | null>(null);
  const { data: openedPlace } = usePlaceDetail(openedPlaceId ?? NaN);
  if (
    openedPlace !== undefined &&
    knownPlaces[openedPlace.place_id] === undefined
  ) {
    setKnownPlaces({ ...knownPlaces, [openedPlace.place_id]: openedPlace });
  }
  const toggleSelected = useCourseAddStore(state => state.toggleSelected);
  const removeSelected = useCourseAddStore(state => state.removeSelected);
  const openSelection = useCourseAddStore(state => state.openSelection);
  const closeSelection = useCourseAddStore(state => state.closeSelection);

  // 열릴 때 이 화면의 칸을 만들고, 닫힐 때 그 칸만 지웁니다. (다른 일정 추가 화면의 선택은 그대로)
  // 장소 상세는 이 화면 위에 열리므로 다녀와도 닫힌 것이 아니라 선택이 유지됩니다.
  useEffect(() => {
    openSelection(selectionId);
    return () => closeSelection(selectionId);
  }, [selectionId, openSelection, closeSelection]);

  // 고르는 사이 방장이 여행 지역을 정하면 목록에는 그 지역의 장소만 남습니다. 먼저 고른 다른 지역 장소는
  // 보이지 않아 뺄 수도 없으므로, 선택에서 빼고 알립니다. (이 화면에서 연 장소 상세에서 고른 것도 같습니다)
  // 보내는 중에는 그대로 두고 실패하면 뺍니다. 담았으면 화면이 닫히므로 빼지 않습니다.
  const tripRegionId = trip?.region_id ?? null;
  const tripRegionName = trip?.region_name ?? '';
  const outsidePlaceIds =
    tripRegionId === null || isAdding || hasAdded
      ? NO_SELECTION
      : selectedPlaceIds.filter(
          id =>
            knownPlaces[id] !== undefined &&
            knownPlaces[id].region_id !== tripRegionId,
        );
  useEffect(() => {
    if (outsidePlaceIds.length === 0) return;
    removeSelected(selectionId, outsidePlaceIds);
    Alert.alert(
      '여행 지역이 정해졌어요',
      `이제 '${tripRegionName}' 장소만 담을 수 있어요. 다른 지역 장소 ${outsidePlaceIds.length}곳은 선택에서 뺐어요.`,
    );
  }, [outsidePlaceIds, tripRegionName, selectionId, removeSelected]);

  // 여행·검색 조건·지역이 같은 동안 그대로인 값. 지도를 맞추는 때와 맨 위에 둘 장소를 정합니다.
  const conditionKey = `${tripId}|${trip?.region_id}|${searchedKeyword}|${filter}`;
  const isSearching = searchedKeyword !== '' || filter !== null;

  // 목록 맨 위에 둘 북마크(최근에 한 것부터). 북마크를 켜고 꺼도 줄이 움직이지 않게 처음 다 받은 목록으로 고정하고,
  // 고정하기 전에는(null) 받은 그대로 씁니다. 조건이 바뀌면 비워, 돌아왔을 때 그때의 북마크로 다시 고정합니다.
  const [fixedBookmarks, setFixedBookmarks] = useState<PlaceSummary[] | null>(
    null,
  );
  if (
    fixedBookmarks === null &&
    bookmarks !== undefined &&
    !isFetchingBookmarks
  ) {
    setFixedBookmarks(bookmarks);
  }
  // 고정한 뒤 다른 멤버가 북마크한 장소는 고정 목록 끝에 붙입니다(받은 페이지 밖의 장소도 보이게).
  // 내가 켠 장소는 붙이지 않아 누른 줄이 움직이지 않습니다.
  const [myToggledIds, setMyToggledIds] = useState(NO_SELECTION);
  const newToggledIds = toggledIds.filter(
    id => id !== undefined && !myToggledIds.includes(id),
  ) as number[];
  if (newToggledIds.length > 0) {
    setMyToggledIds([...myToggledIds, ...new Set(newToggledIds)]);
  }
  if (fixedBookmarks !== null && bookmarks !== undefined) {
    const added = bookmarks.filter(
      place =>
        !myToggledIds.includes(place.place_id) &&
        !toggledIds.includes(place.place_id) &&
        !fixedBookmarks.some(item => item.place_id === place.place_id),
    );
    if (added.length > 0) setFixedBookmarks([...fixedBookmarks, ...added]);
  }

  // 북마크보다도 위에 둘 고른 장소(최근에 고른 것부터). 받은 목록에 없는 장소도 보여, 어떻게 골랐든
  // 보이지 않는 채로 담기거나 뺄 수 없는 장소가 없게 합니다.
  // 체크를 켜고 꺼도 줄이 움직이지 않게 조건이 바뀔 때만 다시 정하고, 검색 중에는 검색 결과만 보이도록 비웁니다.
  const [topPlaceIds, setTopPlaceIds] = useState(NO_SELECTION);
  // 지도가 보고 있는 장소. 아직 옮긴 적이 없으면(null) 처음 지도를 맞춘 목록의 첫 장소입니다.
  const [focusedPlaceId, setFocusedPlaceId] = useState<number | null>(null);
  const [lastConditionKey, setLastConditionKey] = useState(conditionKey);
  if (conditionKey !== lastConditionKey) {
    setLastConditionKey(conditionKey);
    setFixedBookmarks(null);
    setFocusedPlaceId(null);
    setTopPlaceIds(
      isSearching ? NO_SELECTION : [...selectedPlaceIds].reverse(),
    );
  }
  // 지도의 핀으로 아직 고르지 않은 장소를 열었으면 true. 돌아왔을 때 골랐는지 봅니다.
  const [isPickPending, setIsPickPending] = useState(false);
  const [mapFocus, setMapFocus] = useState<MapFocus | null>(null);
  // 지도의 핀에서 고르고 돌아온 횟수. 그때는 목록을 맨 위로 올립니다.
  const [pinCount, setPinCount] = useState(0);
  const { openedPlaceId: detailPlaceId, openPlaceDetail } =
    usePlaceDetailSheet();
  const isDetailOpen = detailPlaceId !== null;
  const [wasDetailOpen, setWasDetailOpen] = useState(isDetailOpen);
  if (isDetailOpen !== wasDetailOpen) {
    setWasDetailOpen(isDetailOpen);
    if (!isDetailOpen && isPickPending) {
      setIsPickPending(false);
      // 고르고 돌아왔으면 시트를 올려 고른 장소의 줄을 보여 주고, 핀은 시트에 가리지 않게 가운데로 옮깁니다.
      if (openedPlaceId !== null && selectedPlaceIds.includes(openedPlaceId)) {
        setPinCount(count => count + 1);
        setFocusedPlaceId(openedPlaceId);
        setTopPlaceIds(current => [
          openedPlaceId,
          ...current.filter(id => id !== openedPlaceId),
        ]);
        setIsSheetExpanded(true);
        setMapFocus({
          id: String(openedPlaceId),
          offsetY: (sheetHeight + Spacing.lg - SEARCH_AREA_HEIGHT) / 2,
          isZoomKept: true,
        });
      }
    }
  }
  // 일차에 담으러 들어와 아직 검색하지 않았을 때만 북마크를 위에 둡니다.
  // (여행 정보를 받기 전에는 지역을 몰라 두지 않습니다)
  const topBookmarks =
    isSelectable && !isSearching && trip !== undefined
      ? (fixedBookmarks ?? bookmarks ?? [])
      : [];
  // 받은 목록보다 위에 둘 줄: 고른 장소 → 북마크. 여행 지역이 있으면 그 지역의 것만 둡니다.
  const topRows = [
    ...topPlaceIds.flatMap(id => knownPlaces[id] ?? []),
    ...topBookmarks,
  ]
    .filter(place => tripRegionId === null || place.region_id === tripRegionId)
    .map(toRow);
  // 겹치면 앞의 자리에 한 줄만 둡니다.
  const rows = [
    ...new Map(
      [...topRows, ...places].map(place => [place.place_id, place]),
    ).values(),
  ];
  // 목록에서 지금 맨 위에 보이는 장소. 스크롤이 멈추면 지도를 그곳으로 옮깁니다.
  const firstVisibleRef = useRef<TripPlaceSummary | null>(null);
  const handleViewableItemsChanged = useCallback<
    NonNullable<FlatListProps<TripPlaceSummary>['onViewableItemsChanged']>
  >(({ viewableItems }) => {
    firstVisibleRef.current = viewableItems[0]?.item ?? null;
  }, []);
  // 목록을 내려 둔 채로 검색 조건을 바꾸거나 핀을 골라도 맨 위의 줄이 보이게 합니다.
  // (안드로이드는 목록의 내용이 바뀌어도 스크롤 위치를 그대로 둡니다)
  const listRef = useRef<FlatList<TripPlaceSummary>>(null);
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [conditionKey, pinCount]);

  const listMapPlaces = places.map(toMapPlace);
  // 여행 지역도 검색 조건도 없는 첫 화면에서는 이 여행에 담긴 장소(모든 일차와 북마크)를 지도에 함께
  // 보여 줍니다. 이때 받은 목록은 전국 장소의 앞부분이라 여행과 관련이 없습니다.
  const canShowSaved = trip?.region_id === null && !isSearching;
  const savedMapPlaces = canShowSaved
    ? [
        ...(courses ?? []).flatMap(item => item.places.map(row => row.place)),
        ...(bookmarks ?? []),
      ].map(toMapPlace)
    : [];
  // 담을 일차에 이미 있는 장소는 아래의 번호 마커로 보이므로, 담긴 장소로 한 번 더 그리지 않습니다.
  const coursePlaceIds = course?.places.map(row => String(row.place.place_id));
  // 같은 장소가 여러 곳에 있으면 마커는 하나만 그립니다.
  // 맨 위에 둔 장소는 북마크를 풀어 담긴 장소에서 빠져도 줄이 있는 동안 핀을 남깁니다.
  const mapPlaces = getUniquePlaces([
    ...listMapPlaces,
    ...[...topRows.map(toMapPlace), ...savedMapPlaces].filter(
      place => !coursePlaceIds?.includes(place.id),
    ),
  ]);

  // 담을 일차에 이미 있는 코스는 번호·경로 선으로 고정해 보여 주고, 검색 결과는 선 없이 따로 띄웁니다.
  // 두 층의 마커 id 가 겹치지 않게 코스 쪽에는 접두어를 붙입니다.
  const routePlaces: RoutePlace[] =
    course?.places.map((coursePlace, index) => ({
      id: `${COURSE_MARKER_PREFIX}${coursePlace.course_place_id}`,
      order: index + 1,
      name: coursePlace.place.place_name,
      latitude: coursePlace.place.y,
      longitude: coursePlace.place.x,
    })) ?? [];

  // 고르는 사이 다른 멤버가 같은 일차에 담아 상한이 줄었으면 넘친 수만큼 빼야 보낼 수 있습니다.
  // 고른 목록은 지우지 않습니다(무엇을 뺄지는 사용자가 정함).
  const overCount = selectedPlaceIds.length - addableCount;

  // 지도를 맞출 곳: 목록의 첫 장소 하나. 모든 마커에 맞추지 않고 그 주변을 확대해 보여 줍니다.
  // 검색 조건이 바뀔 때만 다시 맞춥니다(fitKey). 빈 배열이면 지도를 그대로 둡니다: 아직 받는 중이거나 결과가 없을 때
  const isFitPending =
    isPlacesPending ||
    isPlaceholderData ||
    (isSelectable && isBookmarksLoading);
  const fitPlaces = isFitPending ? [] : rows.slice(0, 1).map(toMapPlace);

  /** 체크박스: 고를 수 있는 수를 넘으면 고르지 않고 안내합니다. */
  function handleToggleSelect(placeId: number) {
    rememberPlace(placeId);
    if (!toggleSelected(selectionId, placeId, addableCount)) {
      alertSelectionLimit(course, handleRefetchCourses);
    }
  }

  /** 목록에 없는 장소도 줄로 그릴 수 있게 북마크 여부를 더합니다. 받은 목록에 있으면 그 값을 씁니다. */
  function toRow(place: PlaceSummary): TripPlaceSummary {
    const listed = places.find(item => item.place_id === place.place_id);
    if (listed !== undefined) return listed;
    const isBookmarked =
      bookmarks?.some(item => item.place_id === place.place_id) ?? false;
    return { ...place, is_bookmarked: isBookmarked };
  }

  /** 지금 목록에 보이는 장소의 정보를 보관합니다. (목록에 없으면 보관해 둔 값을 그대로 둡니다) */
  function rememberPlace(placeId: number) {
    const place = rows.find(item => item.place_id === placeId);
    if (place === undefined) return;
    setKnownPlaces(current => ({ ...current, [placeId]: place }));
  }

  /** 상한으로 막혔을 때 최신 일정을 받아 상한을 다시 계산합니다(다른 멤버가 장소를 뺐을 수 있음). */
  function handleRefetchCourses() {
    void refetchCoursesOrAlert(refetchCourses);
  }

  /** 장소의 마커 id. 담을 일차에 이미 있는 장소는 번호 마커(코스)로 그려져 있습니다. */
  function getMarkerId(placeId: number) {
    const coursePlace = course?.places.find(
      row => row.place.place_id === placeId,
    );
    return coursePlace === undefined
      ? String(placeId)
      : `${COURSE_MARKER_PREFIX}${coursePlace.course_place_id}`;
  }

  /** 목록의 맨 위에 보이는 장소의 마커를 지도 가운데로 옮깁니다. 확대 단계는 그대로 둡니다. */
  function handleScrollStop() {
    const place = firstVisibleRef.current;
    if (place === null) return;
    // 담을 일차에 이미 있는 장소는 번호 마커(코스)로 그려져 있습니다.
    setFocusedPlaceId(place.place_id);
    setMapFocus({
      id: getMarkerId(place.place_id),
      offsetY: (sheetHeight + Spacing.lg - SEARCH_AREA_HEIGHT) / 2,
      isZoomKept: true,
    });
  }

  function handleSearch() {
    setSearchedKeyword(keyword.trim());
  }

  /** 고른 장소들을 그 일차 저녁 끝에 한 번에 담고, 성공하면 코스 화면으로 돌아갑니다. */
  function handleSubmit() {
    // 담는 중에 한 번 더 눌려도 두 번 담기지 않게 합니다.
    if (
      course === undefined ||
      selectedPlaceIds.length === 0 ||
      overCount > 0 ||
      isUpdating
    ) {
      return;
    }
    const selectedNames = selectedPlaceIds.flatMap(id =>
      knownPlaces[id] === undefined ? [] : [knownPlaces[id].place_name],
    );
    addCoursePlaces(
      {
        courseId: course.course_id,
        placeIds: selectedPlaceIds,
        day: course.day,
        placeNames: selectedNames,
      },
      {
        // 이 화면에 있을 때만 돌아갑니다. 이미 떠났으면 불리지 않아 다른 화면을 닫지 않습니다.
        onSuccess: () => router.back(),
        // 실패 안내는 훅이 띄웁니다. 고른 장소는 그대로 두어 다시 누를 수 있게 합니다.
      },
    );
  }

  function handlePressMarker(markerId: string) {
    // 코스 마커는 보여 주기만 합니다. 검색 결과와 담긴 장소의 마커만 장소 상세로 이동합니다.
    if (markerId.startsWith(COURSE_MARKER_PREFIX)) return;
    handlePressPlace(markerId, true);
  }

  function handlePressPlace(placeId: string, isFromMap = false) {
    // 담는 중에는 상세로 가지 않습니다. 상세의 [선택하기]가 보내는 중인 목록을 바꾸고,
    // 성공 후 router.back()이 이 화면 대신 상세를 닫게 되기 때문입니다.
    if (isAdding) return;
    // 상세의 [선택하기]로 고른 장소도 정보를 알 수 있게, 열기 전에 보관합니다.
    rememberPlace(Number(placeId));
    if (isSelectable) {
      setOpenedPlaceId(Number(placeId));
      setIsPickPending(
        isFromMap && !selectedPlaceIds.includes(Number(placeId)),
      );
    }
    // 일차로 들어왔으면 장소 상세에 [선택하기]가, 아니면(북마크만 하는 화면) 추가 버튼이 없습니다.
    // [선택하기]가 이 화면의 칸을 바꾸도록 칸 이름도 넘깁니다.
    // day 는 장소 상세의 [선택하기]가 같은 상한(그 일차 기준)을 계산하는 데 씁니다.
    openPlaceDetail(
      {
        placeId,
        tripId,
        ...(isSelectable && { from: 'add', selectionId, day }),
      },
      { startHeight: coveredBottom, headerHeight },
    );
    // 상세 시트 위의 보이는 지도에 그 장소를 둡니다.
    setFocusedPlaceId(Number(placeId));
    setMapFocus({
      id: getMarkerId(Number(placeId)),
      offsetY:
        (getDetailHeight(coveredBottom, windowHeight) - SEARCH_AREA_HEIGHT) / 2,
    });
  }

  // 받은 목록이 비었을 때(받는 중·실패·결과 없음)
  const emptyNotice =
    isPlacesPending && !hasPlacesError && !isTripMissing ? (
      <ActivityIndicator color={Colors.blue} />
    ) : hasPlacesError || isTripMissing ? (
      <View style={styles.errorBox}>
        <AppText style={styles.empty}>장소를 불러오지 못했어요.</AppText>
        <Button
          title={isRetrying ? '다시 불러오는 중…' : '다시 시도'}
          variant="secondary"
          disabled={isRetrying}
          onPress={() => void (isTripMissing ? refetchTrip() : refetchPlaces())}
        />
      </View>
    ) : (
      <AppText style={styles.empty}>검색 결과가 없어요.</AppText>
    );

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: day ? '일정 추가' : '장소 추가' }} />
      <View style={styles.mapArea}>
        <PlaceMap
          places={mapPlaces}
          routePlaces={routePlaces}
          fitPlaces={fitPlaces}
          fitKey={conditionKey}
          // 위쪽은 검색창·칩이, 아래쪽은 바텀시트가 덮으므로 그 사이의 보이는 지도에 맞춥니다.
          topInset={SEARCH_AREA_HEIGHT}
          // 시트를 접고 펴도 지도가 움직이지 않게, 늘 펼친 시트 기준으로 가운데를 잡습니다.
          bottomInset={sheetHeight + Spacing.lg}
          isCenterFixed
          isClustered
          coveredBottom={coveredBottom}
          // 고른 장소의 마커는 노란색으로 보입니다.
          selectedIds={selectedPlaceIds.map(String)}
          focus={mapFocus}
          onMarkerPress={handlePressMarker}
        />
        <View style={styles.searchOverlay} pointerEvents="box-none">
          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <TextInput
                accessibilityLabel="장소 검색어"
                style={styles.searchInput}
                value={keyword}
                placeholder="검색어를 입력해주세요"
                placeholderTextColor={Colors.textHint}
                returnKeyType="search"
                onChangeText={setKeyword}
                onSubmitEditing={handleSearch}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="검색"
              onPress={handleSearch}
            >
              <View style={styles.searchButton}>
                <Search size={FontSize.title} color={Colors.textSecondary} />
              </View>
            </Pressable>
          </View>
          <PlaceCategoryChips selected={filter} onSelect={setFilter} />
        </View>
      </View>

      <PlaceSearchSheet
        isHidden={isDetailOpen}
        expandedHeight={sheetHeight}
        bottomInset={insets.bottom}
        peekHeight={PEEK_HEIGHT_WITH_LINE}
        isExpanded={isSheetExpanded}
        onExpandedChange={setIsSheetExpanded}
        header={
          <View style={styles.sheetHeader}>
            <AppText
              accessibilityRole="header"
              style={styles.panelTitle}
              numberOfLines={1}
            >
              {trip?.region_name ? `${trip.region_name} 장소` : '장소'}
            </AppText>
          </View>
        }
      >
        <FlatList
          ref={listRef}
          style={styles.list}
          data={rows}
          keyExtractor={place => String(place.place_id)}
          keyboardShouldPersistTaps="handled"
          viewabilityConfig={VIEWABILITY_CONFIG}
          onViewableItemsChanged={handleViewableItemsChanged}
          onMomentumScrollEnd={handleScrollStop}
          // 튕기지 않고 손을 뗀 경우에는 onMomentumScrollEnd 가 오지 않습니다.
          onScrollEndDrag={event => {
            const speed = Math.abs(event.nativeEvent.velocity?.y ?? 0);
            if (speed < 0.1) handleScrollStop();
          }}
          // 고른 장소·담긴 일차는 data 밖의 값이라 바뀌면 다시 그리도록 알려 줍니다.
          extraData={[selectedPlaceIds, courses, focusedPlaceId]}
          contentContainerStyle={styles.listContent}
          // 끝에 가까워지면 다음 쪽을 받습니다. 실패한 뒤에는 버튼으로만 다시 시도합니다.
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            // 검색어를 바꿔 이전 목록을 보여 주는 동안에는 받지 않습니다.
            // 북마크 뒤의 재조회 중에 다음 쪽을 받으면 재조회가 취소되어, 어떤 조회든 끝난 뒤에 받습니다.
            if (
              hasNextPage &&
              !isPlaceholderData &&
              !isFetchingPlaces &&
              !isFetchNextPageError
            ) {
              void fetchNextPage();
            }
          }}
          // 받아 둔 목록은 그대로 두고, 다시 받기에 실패했다는 것과 재시도를 위에 보여줍니다.
          ListHeaderComponent={
            isRefetchError && places.length > 0 ? (
              <View style={styles.errorBox}>
                <AppText accessibilityRole="alert" style={styles.empty}>
                  목록을 새로 불러오지 못했어요.
                </AppText>
                <Button
                  title={isFetchingPlaces ? '다시 불러오는 중…' : '다시 시도'}
                  variant="secondary"
                  disabled={isFetchingPlaces}
                  onPress={() => void refetchPlaces()}
                />
              </View>
            ) : undefined
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <ActivityIndicator color={Colors.blue} />
            ) : isFetchNextPageError ? (
              <Button
                title="더 불러오기"
                variant="secondary"
                disabled={isFetchingPlaces}
                onPress={() => void fetchNextPage()}
              />
            ) : places.length === 0 && rows.length > 0 ? (
              // 맨 위에 둔 장소만 있을 때도 받는 중·실패·다시 시도가 보이게 합니다.
              emptyNotice
            ) : undefined
          }
          ListEmptyComponent={emptyNotice}
          renderItem={({ item }) => (
            <AddPlaceItem
              name={item.place_name}
              detail={item.detail}
              address={item.address}
              days={
                courses === undefined
                  ? []
                  : getCourseDays(courses, item.place_id)
              }
              isSelectable={isSelectable}
              isSelected={selectedPlaceIds.includes(item.place_id)}
              isBookmarked={item.is_bookmarked}
              isHighlighted={
                item.place_id === (focusedPlaceId ?? rows[0]?.place_id)
              }
              isDisabled={isAdding}
              onPress={() => handlePressPlace(String(item.place_id))}
              onToggleSelect={() => handleToggleSelect(item.place_id)}
              onToggleBookmark={() =>
                toggleBookmark({
                  placeId: item.place_id,
                  isBookmarked: item.is_bookmarked,
                })
              }
            />
          )}
        />
        {isSelectable && (
          <View style={styles.footer}>
            {/* 코스를 아직 못 받았으면 담을 일차를 모르므로, 받는 중·실패를 구분해 알립니다.
                (받아 둔 코스가 있으면 뒤에서 다시 받다 실패해도 그대로 담을 수 있습니다) */}
            {courses === undefined && hasCoursesError ? (
              <>
                <AppText style={styles.footerMessage}>
                  일정을 불러오지 못했어요.
                </AppText>
                <Button
                  title={isFetchingCourses ? '다시 불러오는 중…' : '다시 시도'}
                  variant="secondary"
                  disabled={isFetchingCourses}
                  onPress={() => void refetchCourses()}
                />
              </>
            ) : courses === undefined ? (
              <Button title="일정을 불러오는 중…" disabled />
            ) : course === undefined ? (
              // 주소의 day 가 이 여행에 없는 일차인 경우
              <AppText style={styles.footerMessage}>
                {day}일차를 찾을 수 없어요.
              </AppText>
            ) : (
              <>
                {(addableCount === 0 || overCount > 0) && (
                  <>
                    <AppText style={styles.footerMessage}>
                      {getOverLimitMessage(day, addableCount, overCount)}
                    </AppText>
                    {/* 다른 멤버가 장소를 뺐다면 다시 받아 상한이 늘 수 있습니다. */}
                    <Button
                      title={
                        isFetchingCourses
                          ? '다시 불러오는 중…'
                          : '일정 다시 불러오기'
                      }
                      variant="secondary"
                      disabled={isFetchingCourses}
                      onPress={handleRefetchCourses}
                    />
                  </>
                )}
                <Button
                  title={getSubmitTitle(
                    day,
                    selectedPlaceIds.length,
                    addableCount,
                    isAdding,
                  )}
                  disabled={
                    selectedPlaceIds.length === 0 || overCount > 0 || isUpdating
                  }
                  onPress={handleSubmit}
                />
              </>
            )}
          </View>
        )}
      </PlaceSearchSheet>
    </View>
  );
}

/** 서버의 장소를 지도 마커로 바꿉니다. */
function toMapPlace(place: {
  place_id: number;
  x: number;
  y: number;
  place_name: string;
}): MapPlace {
  return {
    id: String(place.place_id),
    latitude: place.y,
    longitude: place.x,
    name: place.place_name,
  };
}

/** 같은 장소가 여러 번 있으면 하나만 남깁니다. (지도의 마커 id 는 겹치면 안 됩니다) */
function getUniquePlaces(places: MapPlace[]) {
  return [...new Map(places.map(place => [place.id, place])).values()];
}

/** 아래 버튼 글자: 고른 수, 고를 수 있는 수, 담는 중인지에 따라 바뀝니다. */
function getSubmitTitle(
  day: string,
  count: number,
  addableCount: number,
  isAdding: boolean,
) {
  if (isAdding) return '담는 중…';
  if (count === 0) return '추가할 장소를 골라 주세요';
  return `${day}일차에 ${count}곳 추가 (최대 ${addableCount}곳)`;
}

/** 고른 수가 고를 수 있는 수보다 많을 때(고르는 사이 상한이 줄어듦) 안내 */
function getOverLimitMessage(
  day: string,
  addableCount: number,
  overCount: number,
) {
  if (addableCount === 0) return `${day}일차가 가득 찼어요.`;
  return `${day}일차에는 ${addableCount}곳만 더 담을 수 있어요. ${overCount}곳을 빼 주세요.`;
}

/** 카테고리 칩은 서버에 category_id 로 보냅니다. 전체(null)는 카테고리 조건이 없습니다. */
function getCategoryId(filter: PlaceCategoryFilter) {
  return (
    PLACE_CATEGORIES.find(category => category.code === filter)?.id ?? null
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  mapArea: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  searchOverlay: {
    position: 'absolute',
    top: Spacing.md,
    left: 0,
    right: 0,
    gap: Spacing.xs,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  searchBox: {
    flex: 1,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.stroke,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: FontFamily.base,
    fontSize: FontSize.title,
    color: Colors.text,
  },
  searchButton: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
  list: { flex: 1 },
  sheetHeader: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
  },
  listContent: {
    padding: Spacing.md,
    // 나머지 왼쪽 여백은 줄의 체크박스 버튼이 가져, 그만큼 눌리는 영역이 넓어집니다.
    paddingLeft: Spacing.sm,
    gap: Spacing.md,
  },
  footer: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  footerMessage: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  panelTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
  },
  errorBox: { gap: Spacing.sm },
  empty: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
