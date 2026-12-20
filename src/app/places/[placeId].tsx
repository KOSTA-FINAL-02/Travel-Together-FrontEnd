import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Pin } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { DayPickerSheet } from '@/components/day-picker-sheet';
import { CategoryTag } from '@/components/place/category-tag';
import { PlaceVoteSheet } from '@/components/place/place-vote-sheet';
import { ReviewItem } from '@/components/place/review-item';
import { ReviewSheet } from '@/components/place/review-sheet';
import { PlaceMap } from '@/components/place-map';
import { getCategoryLabel } from '@/constants/category';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { MAX_PLACES_PER_ADD } from '@/constants/course';
import {
  alertSelectionLimit,
  getAddablePlaceCount,
  getCourseDays,
  getFullDays,
  isCourseFull,
  refetchCoursesOrAlert,
  useAddCoursePlaces,
  useIsAddingCoursePlaces,
  useIsUpdatingCourse,
  useCourses,
} from '@/hooks/use-course';
import { usePlaces } from '@/hooks/use-place';
import { getSelection, useCourseAddStore } from '@/stores/course-add-store';
import type { Review } from '@/types/place';

export default function PlaceScreen() {
  // tripId 가 있으면 여행 안에서 들어온 것입니다. 없으면(마이페이지·지도 탭 등) 정보와 리뷰만 보여 줍니다.
  // from: 어느 화면에서 열었는지. 일정에 담는 버튼이 달라집니다.
  //  - 'bookmark'(코스 화면 북마크): [일정 추가] → 일차 고르기 → 바로 담기
  //  - 'add'(일정 추가 화면, 일차로 들어옴): [선택하기] → 그 화면(selectionId 칸)의 체크와 같은 목록.
  //    칸이 없으면(일정 추가 화면이 닫혔거나 주소로 바로 열림) 고를 곳이 없으므로 버튼을 숨깁니다.
  //  - 없음(코스 일차 탭 등): 담는 버튼 없음
  //  day: 'add' 일 때 일정 추가 화면의 일차. [선택하기]도 그 화면과 같은 상한(그 일차 기준)을 따릅니다.
  const { placeId, tripId, from, selectionId, day } = useLocalSearchParams<{
    placeId: string;
    tripId?: string;
    from?: 'bookmark' | 'add';
    selectionId?: string;
    day?: string;
  }>();
  const { places, toggleBookmark } = usePlaces();
  // 담긴 일차와 담을 일차는 코스 데이터에서 가져옵니다. (tripId 가 없으면 조회하지 않습니다)
  const {
    data: courses,
    // 받은 코스가 없을 때 '불러오는 중'과 '실패(다시 불러오기)'를 나눠 보여 줍니다.
    isFetching: isFetchingCourses,
    isError: isCoursesError,
    refetch: refetchCourses,
  } = useCourses(Number(tripId));
  const { mutate: addCoursePlaces } = useAddCoursePlaces(Number(tripId));
  // 담는 중이면 '담는 중…'으로 보여 줍니다.
  const isAdding = useIsAddingCoursePlaces(Number(tripId));
  // 이 여행의 코스를 바꾸는 중(다른 화면의 담기·삭제·옮기기 포함)이면 담기를 막습니다.
  const isUpdating = useIsUpdatingCourse(Number(tripId));
  // 칸이 없으면 undefined 입니다.
  const selectedPlaceIds = useCourseAddStore(state =>
    selectionId === undefined
      ? undefined
      : getSelection(state.selections, selectionId),
  );
  const toggleSelected = useCourseAddStore(state => state.toggleSelected);
  // [선택하기]의 상한: 일정 추가 화면과 같은 계산(코스를 아직 모르면 한 번 상한만)
  const selectingCourse = courses?.find(item => item.day === Number(day));
  const addableCount =
    selectingCourse === undefined
      ? MAX_PLACES_PER_ADD
      : getAddablePlaceCount(selectingCourse);
  const place = places.find(item => item.place_id === Number(placeId));
  const [addedReviews, setAddedReviews] = useState<Review[]>([]);
  const [openSheet, setOpenSheet] = useState<'REVIEW' | 'VOTE' | 'DAY' | null>(
    null,
  );

  if (place === undefined) {
    return (
      <View style={styles.center}>
        <AppText style={styles.empty}>장소를 찾을 수 없어요.</AppText>
        <Button title="뒤로 가기" onPress={() => router.back()} />
      </View>
    );
  }

  const reviews = [...addedReviews, ...place.reviews];
  const {
    place_id,
    place_name: placeName,
    is_bookmarked: isBookmarked,
  } = place;
  const days = courses === undefined ? [] : getCourseDays(courses, place_id);
  const isSelected = selectedPlaceIds?.includes(place_id) ?? false;
  const categoryLabel = getCategoryLabel(place.category_code);

  /** 일차 고르기 창의 [담기]: 그 일차 저녁 끝에 바로 담습니다. */
  function handlePickDay(day: number) {
    setOpenSheet(null);
    const course = courses?.find(item => item.day === day);
    // 담는 중에 한 번 더 눌려도 두 번 담기지 않게 합니다.
    // 꽉 찬 일차는 창에서 고를 수 없지만, 창을 연 사이 꽉 찼을 수 있어 한 번 더 확인합니다.
    if (course === undefined || isUpdating || isCourseFull(course)) return;
    // 실패 안내는 훅이 띄웁니다(화면을 떠나도 뜨도록).
    addCoursePlaces({
      courseId: course.course_id,
      placeIds: [place_id],
      day,
      placeNames: [placeName],
    });
  }

  function handleSubmitReview(content: string, chips: string[]) {
    setAddedReviews(current => [
      {
        review_id: -(current.length + 1),
        member_name: '나',
        content,
        chips,
        created_at: new Date().toISOString().slice(0, 10),
      },
      ...current,
    ]);
    setOpenSheet(null);
  }

  return (
    <View style={styles.screen}>
      <ScrollView>
        <View style={styles.mapArea}>
          <PlaceMap
            places={[
              {
                id: String(place.place_id),
                order: 1,
                name: place.place_name,
                latitude: place.y,
                longitude: place.x,
              },
            ]}
          />
        </View>

        <View style={styles.body}>
          <View style={styles.summary}>
            <View style={styles.tags}>
              {categoryLabel !== null && <CategoryTag label={categoryLabel} />}
              {tripId !== undefined &&
                days.map(item => (
                  <CategoryTag key={item} label={`${item}일차에 담김`} />
                ))}
            </View>
            <View style={styles.titleRow}>
              <AppText accessibilityRole="header" style={styles.name}>
                {place.place_name}
              </AppText>
              {place.detail !== null && (
                <AppText style={styles.detail}>{place.detail}</AppText>
              )}
            </View>
            <AppText style={styles.info}>{place.address}</AppText>
            {place.opening_hours.length > 0 && (
              <View style={styles.hours}>
                <AppText style={styles.info}>운영 시간</AppText>
                <AppText style={styles.info}>
                  {place.opening_hours.join('\n')}
                </AppText>
              </View>
            )}
          </View>

          <View style={styles.photo}>
            <AppText style={styles.photoLabel}>사진</AppText>
          </View>

          <View>
            <View style={styles.reviewHeader}>
              <AppText accessibilityRole="header" style={styles.reviewTitle}>
                리뷰
              </AppText>
              <Pressable
                accessibilityRole="button"
                onPress={() => setOpenSheet('REVIEW')}
              >
                <View style={styles.writeButton}>
                  <AppText style={styles.writeLabel}>리뷰 쓰기</AppText>
                </View>
              </Pressable>
            </View>
            {reviews.length === 0 ? (
              <AppText style={styles.empty}>아직 리뷰가 없어요.</AppText>
            ) : (
              reviews.map(review => (
                <ReviewItem key={review.review_id} review={review} />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <SafeAreaView style={styles.footer} edges={['bottom']}>
        {tripId !== undefined && (
          <View style={styles.footerRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isBookmarked ? '북마크 해제' : '북마크'}
              accessibilityState={{ selected: isBookmarked }}
              onPress={() => toggleBookmark(place_id)}
            >
              <View style={styles.bookmarkButton}>
                <Pin
                  size={FontSize.lg}
                  color={Colors.blue}
                  fill={isBookmarked ? Colors.blue : 'none'}
                />
              </View>
            </Pressable>
            <View style={styles.footerButtons}>
              <View style={styles.footerButton}>
                <Button
                  title="투표 올리기"
                  variant="outline"
                  size="lg"
                  onPress={() => setOpenSheet('VOTE')}
                />
              </View>
              {from === 'bookmark' && (
                <View style={styles.footerButton}>
                  {/* 이미 받은 코스가 있으면 다시 조회에 실패해도 그 코스로 담습니다.
                      받은 코스가 없을 때만 조회 상태를 보여 줍니다. */}
                  {courses === undefined && isFetchingCourses ? (
                    <Button title="불러오는 중…" size="lg" disabled />
                  ) : courses === undefined && isCoursesError ? (
                    // 실패했을 때만 다시 조회합니다. 주소의 tripId 가 숫자가 아니면
                    // 조회 자체를 하지 않으므로(실패 아님) 이 버튼도 띄우지 않습니다.
                    <Button
                      title="다시 불러오기"
                      variant="outline"
                      size="lg"
                      onPress={() => void refetchCourses()}
                    />
                  ) : (
                    <Button
                      title={isAdding ? '담는 중…' : '일정 추가'}
                      size="lg"
                      // 코스를 받기 전에는 고를 일차를 모릅니다.
                      disabled={courses === undefined || isUpdating}
                      onPress={() => {
                        setOpenSheet('DAY');
                        // 고르는 순간 최신 일정이 필요합니다. 받아 오면 "가득" 표시가 열린 창에서 바뀝니다.
                        void refetchCourses();
                      }}
                    />
                  )}
                </View>
              )}
              {/* 일정 추가 화면의 칸이 살아 있을 때만: 고른 결과를 담을 화면이 있어야 합니다. */}
              {from === 'add' &&
                selectionId !== undefined &&
                selectedPlaceIds !== undefined && (
                  <View style={styles.footerButton}>
                    <Button
                      title={isSelected ? '선택 해제' : '선택하기'}
                      variant={isSelected ? 'muted' : 'primary'}
                      size="lg"
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => {
                        if (
                          !toggleSelected(selectionId, place_id, addableCount)
                        ) {
                          alertSelectionLimit(selectingCourse, () => {
                            void refetchCoursesOrAlert(refetchCourses);
                          });
                        }
                      }}
                    />
                  </View>
                )}
            </View>
          </View>
        )}
      </SafeAreaView>

      {/* 헤더를 숨기고 지도 위에 뒤로 가기 버튼을 띄웁니다. */}
      <SafeAreaView
        style={styles.backOverlay}
        edges={['top']}
        pointerEvents="box-none"
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          style={styles.backArea}
          onPress={() => router.back()}
        >
          <View style={styles.backButton}>
            <ChevronLeft size={FontSize.lg} color={Colors.textSecondary} />
          </View>
        </Pressable>
      </SafeAreaView>

      {openSheet === 'REVIEW' && (
        <ReviewSheet
          placeName={place.place_name}
          onSubmit={handleSubmitReview}
          onClose={() => setOpenSheet(null)}
        />
      )}
      {openSheet === 'DAY' && courses !== undefined && (
        // 같은 날 같은 장소를 여러 번 담을 수 있으므로 이미 담긴 일차도 고를 수 있습니다.
        <DayPickerSheet
          placeName={place.place_name}
          days={courses.map(course => course.day)}
          addedDays={days}
          fullDays={getFullDays(courses)}
          onSubmit={handlePickDay}
          onClose={() => setOpenSheet(null)}
        />
      )}
      {openSheet === 'VOTE' && (
        <PlaceVoteSheet
          placeName={place.place_name}
          detail={place.detail}
          onSubmit={() => setOpenSheet(null)}
          onClose={() => setOpenSheet(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
  },
  mapArea: { height: 350 },
  body: { padding: Spacing.md, gap: Spacing.md },
  summary: { gap: Spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.xs },
  name: {
    flexShrink: 1,
    fontSize: FontSize.xl,
    fontWeight: '600',
    color: Colors.black,
  },
  detail: {
    fontSize: FontSize.body,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  info: { fontSize: FontSize.xs, fontWeight: '500', color: Colors.black },
  hours: { flexDirection: 'row', gap: Spacing.md },
  photo: {
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.card,
    backgroundColor: Colors.imagePlaceholder,
  },
  photoLabel: { fontSize: FontSize.body, color: Colors.black },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewTitle: {
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.black,
  },
  writeButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + Spacing.xs,
    borderWidth: 1,
    borderColor: Colors.blue,
    borderRadius: Radius.sm,
  },
  writeLabel: {
    fontSize: FontSize.body,
    fontWeight: '700',
    color: Colors.blue,
  },
  empty: {
    paddingVertical: Spacing.lg,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  footer: { backgroundColor: Colors.surface },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
  },
  bookmarkButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: Colors.lightBlue,
  },
  footerButtons: { flex: 1, flexDirection: 'row', gap: Spacing.md },
  footerButton: { flex: 1 },
  backOverlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  backArea: { alignSelf: 'flex-start', padding: Spacing.md },
  backButton: {
    width: 45,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    boxShadow: Shadow.card,
  },
});
