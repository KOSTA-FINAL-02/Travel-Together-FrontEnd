import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ChevronDown, Search } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { AddPlaceItem } from '@/components/course/add-place-item';
import {
  type PlaceFilter,
  PlaceFilterChips,
} from '@/components/course/place-filter-chips';
import { type MapPlace, PlaceMap } from '@/components/place-map';
import {
  Colors,
  FontFamily,
  FontSize,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';
import {
  alertSelectionLimit,
  getAddablePlaceCount,
  getCourseDays,
  refetchCoursesOrAlert,
  useAddCoursePlaces,
  useIsAddingCoursePlaces,
  useIsUpdatingCourse,
  useCourses,
} from '@/hooks/use-course';
import { MAX_PLACES_PER_ADD } from '@/constants/course';
import { usePlaces } from '@/hooks/use-place';
import {
  createSelectionId,
  getSelection,
  useCourseAddStore,
} from '@/stores/course-add-store';
import type { Place } from '@/types/place';

/** 칸이 아직 없을 때(첫 화면 그리기) 쓰는 빈 목록. 매번 새 배열을 만들면 다시 그리기가 반복됩니다. */
const NO_SELECTION: number[] = [];

export default function CourseAddScreen() {
  // day 는 일차를 고르고 들어온 경우에만 있습니다. 그때는 장소를 여러 개 골라 그 일차에 한 번에 담습니다.
  // 없으면(북마크의 [장소 추가]) 장소를 찾아 북마크만 하는 화면이 되고, 일차에 담기는 북마크 화면에서 합니다.
  const { tripId, day } = useLocalSearchParams<{
    tripId: string;
    day?: string;
  }>();
  const isSelectable = day !== undefined;
  const { places, toggleBookmark } = usePlaces();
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
  const { mutate: addCoursePlaces } = useAddCoursePlaces(Number(tripId));
  // 담는 중('담는 중…' 글자, 장소 줄 막기)
  const isAdding = useIsAddingCoursePlaces(Number(tripId));
  // 이 여행의 코스를 바꾸는 중(다른 화면의 삭제·옮기기 포함)이면 담기를 막습니다.
  const isUpdating = useIsUpdatingCourse(Number(tripId));
  const [keyword, setKeyword] = useState('');
  const [searchedKeyword, setSearchedKeyword] = useState('');
  const [filter, setFilter] = useState<PlaceFilter>('ALL');
  // 고른 장소들(고른 순서대로 담깁니다). 검색어·필터를 바꿔도 유지합니다.
  // 이 화면에서 연 장소 상세의 [선택하기]도 같은 목록을 바꾸므로 store 의 이 화면 칸에 둡니다.
  const [selectionId] = useState(createSelectionId);
  const selectedPlaceIds =
    useCourseAddStore(state => getSelection(state.selections, selectionId)) ??
    NO_SELECTION;
  const toggleSelected = useCourseAddStore(state => state.toggleSelected);
  const openSelection = useCourseAddStore(state => state.openSelection);
  const closeSelection = useCourseAddStore(state => state.closeSelection);

  // 열릴 때 이 화면의 칸을 만들고, 닫힐 때 그 칸만 지웁니다. (다른 일정 추가 화면의 선택은 그대로)
  // 장소 상세는 이 화면 위에 열리므로 다녀와도 닫힌 것이 아니라 선택이 유지됩니다.
  useEffect(() => {
    openSelection(selectionId);
    return () => closeSelection(selectionId);
  }, [selectionId, openSelection, closeSelection]);

  const visiblePlaces = places.filter(
    place =>
      matchesFilter(place, filter) &&
      place.place_name.includes(searchedKeyword),
  );
  const mapPlaces: MapPlace[] = visiblePlaces.map((place, index) => ({
    id: String(place.place_id),
    order: index + 1,
    name: place.place_name,
    latitude: place.y,
    longitude: place.x,
  }));

  // 고르는 사이 다른 멤버가 같은 일차에 담아 상한이 줄었으면 넘친 수만큼 빼야 보낼 수 있습니다.
  // 고른 목록은 지우지 않습니다(무엇을 뺄지는 사용자가 정함).
  const overCount = selectedPlaceIds.length - addableCount;

  /** 체크박스: 고를 수 있는 수를 넘으면 고르지 않고 안내합니다. */
  function handleToggleSelect(placeId: number) {
    if (!toggleSelected(selectionId, placeId, addableCount)) {
      alertSelectionLimit(course, handleRefetchCourses);
    }
  }

  /** 상한으로 막혔을 때 최신 일정을 받아 상한을 다시 계산합니다(다른 멤버가 장소를 뺐을 수 있음). */
  function handleRefetchCourses() {
    void refetchCoursesOrAlert(refetchCourses);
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
    const placeNames = selectedPlaceIds.flatMap(id => {
      const place = places.find(item => item.place_id === id);
      return place === undefined ? [] : [place.place_name];
    });
    addCoursePlaces(
      {
        courseId: course.course_id,
        placeIds: selectedPlaceIds,
        day: course.day,
        placeNames,
      },
      {
        // 이 화면에 있을 때만 돌아갑니다. 이미 떠났으면 불리지 않아 다른 화면을 닫지 않습니다.
        onSuccess: () => router.back(),
        // 실패 안내는 훅이 띄웁니다. 고른 장소는 그대로 두어 다시 누를 수 있게 합니다.
      },
    );
  }

  function handlePressPlace(placeId: string) {
    // 담는 중에는 상세로 가지 않습니다. 상세의 [선택하기]가 보내는 중인 목록을 바꾸고,
    // 성공 후 router.back()이 이 화면 대신 상세를 닫게 되기 때문입니다.
    if (isAdding) return;
    router.push({
      pathname: '/places/[placeId]',
      // 일차로 들어왔으면 장소 상세에 [선택하기]가, 아니면(북마크만 하는 화면) 추가 버튼이 없습니다.
      // [선택하기]가 이 화면의 칸을 바꾸도록 칸 이름도 넘깁니다.
      params: {
        placeId,
        tripId,
        // day 는 장소 상세의 [선택하기]가 같은 상한(그 일차 기준)을 계산하는 데 씁니다.
        ...(isSelectable && { from: 'add', selectionId, day }),
      },
    });
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: day ? '일정 추가' : '장소 추가' }} />
      <View style={styles.mapArea}>
        <PlaceMap
          places={mapPlaces}
          // 고른 장소의 마커는 노란색으로 보입니다.
          selectedIds={selectedPlaceIds.map(String)}
          onMarkerPress={handlePressPlace}
        />
        <View style={styles.searchOverlay} pointerEvents="box-none">
          <View style={styles.searchRow}>
            <View style={styles.searchBox}>
              <View style={styles.region}>
                <AppText style={styles.regionLabel}>정선</AppText>
                <ChevronDown size={FontSize.title} color={Colors.black} />
              </View>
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
          <PlaceFilterChips selected={filter} onSelect={setFilter} />
        </View>
      </View>

      <SafeAreaView style={styles.panel} edges={['bottom']}>
        <FlatList
          data={visiblePlaces}
          keyExtractor={place => String(place.place_id)}
          keyboardShouldPersistTaps="handled"
          // 고른 장소·담긴 일차는 data 밖의 값이라 바뀌면 다시 그리도록 알려 줍니다.
          extraData={[selectedPlaceIds, courses]}
          contentContainerStyle={styles.listContent}
          ListHeaderComponent={
            <AppText accessibilityRole="header" style={styles.panelTitle}>
              장소
            </AppText>
          }
          ListEmptyComponent={
            <AppText style={styles.empty}>검색 결과가 없어요.</AppText>
          }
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
              isDisabled={isAdding}
              onPress={() => handlePressPlace(String(item.place_id))}
              onToggleSelect={() => handleToggleSelect(item.place_id)}
              onToggleBookmark={() => toggleBookmark(item.place_id)}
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
      </SafeAreaView>
    </View>
  );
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

function matchesFilter(place: Place, filter: PlaceFilter) {
  if (filter === 'ALL') return true;
  if (filter === 'BOOKMARK') return place.is_bookmarked;
  return place.category_code === filter;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  mapArea: { height: '43%' },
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
  region: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  regionLabel: { fontSize: FontSize.body, color: Colors.black },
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
  panel: {
    flex: 1,
    marginTop: -Radius.lg,
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    backgroundColor: Colors.surface,
  },
  listContent: { padding: Spacing.md, gap: Spacing.md },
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
    marginBottom: Spacing.sm,
  },
  empty: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
