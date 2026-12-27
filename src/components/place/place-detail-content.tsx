import { router } from 'expo-router';
import { ChevronLeft, Pin } from 'lucide-react-native';
import { type ReactElement, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  type ComposedGesture,
  GestureDetector,
} from 'react-native-gesture-handler';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BlocksErrorNotice } from '@/components/blocks-error-notice';
import { Button } from '@/components/button';
import { DayPickerSheet } from '@/components/day-picker-sheet';
import { CategoryTag } from '@/components/place/category-tag';
import { PlacePhoto } from '@/components/place/place-photo';
import { PlaceSourceCredit } from '@/components/place/place-source-credit';
import {
  PlaceVoteSheet,
  type PlaceVoteInput,
} from '@/components/place/place-vote-sheet';
import { ReviewItem } from '@/components/place/review-item';
import { ReviewSheet } from '@/components/place/review-sheet';
import { PlaceMap } from '@/components/place-map';
import { PressableScale } from '@/components/pressable-scale';
import { ReportSheet } from '@/components/report-sheet';
import { getCategoryLabel } from '@/constants/category';
import { PLACE_CATEGORIES } from '@/constants/place-category';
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
import {
  useBookmarks,
  useCreateReview,
  useDeleteReview,
  usePlaceDetail,
  useReviews,
  useToggleBookmark,
  useUpdateReview,
} from '@/hooks/use-place';
import { useBlockedMembers } from '@/hooks/use-block';
import { useRequireLogin } from '@/hooks/use-login-guard';
import { useReportMenu } from '@/hooks/use-report';
import { useCreateVote } from '@/hooks/use-vote';
import { useAuthStore } from '@/stores/auth-store';
import { getSelection, useCourseAddStore } from '@/stores/course-add-store';
import type { PlaceDetailRequest } from '@/stores/place-detail-store';
import type {
  CreateReviewRequest,
  GetPlaceResponse,
  Place,
  Review,
} from '@/types/place';

/**
 * 서버에서 받은 장소 정보를 화면의 모양으로 바꿉니다.
 */
function toPlace(fetched: GetPlaceResponse): Place {
  const category = PLACE_CATEGORIES.find(
    item => item.id === fetched.category_id,
  );
  return {
    place_id: fetched.place_id,
    place_name: fetched.place_name,
    category_code: category?.code ?? 'TOUR',
    detail: fetched.detail,
    address: fetched.address,
    x: fetched.x,
    y: fetched.y,
    image_url: fetched.image_url,
    place_detail: fetched.place_detail,
  };
}

type PlaceDetailContentProps = PlaceDetailRequest & {
  /** true 면 지도 위 바텀시트 안에 그립니다. 뒤의 지도를 쓰므로 자체 지도와 뒤로 가기 버튼이 없습니다. */
  isInSheet?: boolean;
  /** false 면 스크롤을 막습니다. (시트가 반만 올라와 있어 끌기로 올려야 할 때) */
  isScrollEnabled?: boolean;
  /** 주면 본문 스크롤에 붙입니다. (시트를 본문에서 끌어 내리기) */
  scrollGesture?: ComposedGesture;
  onScrollOffsetChange?: (offset: number) => void;
  /** 장소를 못 불러왔을 때의 [뒤로 가기], 지도 위의 뒤로 가기 */
  onClose: () => void;
};

/** 장소 상세의 내용. 장소 상세 화면과 지도 화면들의 바텀시트가 함께 씁니다. */
export function PlaceDetailContent({
  placeId,
  tripId: tripIdParam,
  from,
  selectionId,
  day,
  isInSheet = false,
  isScrollEnabled = true,
  scrollGesture,
  onScrollOffsetChange,
  onClose,
}: PlaceDetailContentProps) {
  const insets = useSafeAreaInsets();
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  // 로그인 전에는 여행 밖에서 연 것처럼 정보와 리뷰만 보여 줍니다. (여행 데이터를 조회하지 않습니다)
  const tripId = isLoggedIn ? tripIdParam : undefined;
  // 북마크는 이 여행(tripId)의 서버 값입니다. 여행 밖에서 열면 조회하지 않고 버튼도 없습니다.
  const {
    data: bookmarks,
    isError: hasBookmarksError,
    isFetching: isFetchingBookmarks,
    refetch: refetchBookmarks,
  } = useBookmarks(Number(tripId));
  const { mutate: toggleBookmark } = useToggleBookmark(Number(tripId));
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
  const { mutate: createVote, isPending: isCreatingVote } = useCreateVote(
    Number(tripId),
  );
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
  const {
    data: fetchedPlace,
    isLoading: isPlaceLoading,
    isError: isPlaceError,
    refetch: refetchPlace,
  } = usePlaceDetail(Number(placeId));
  const memberId = useAuthStore(state => state.memberId);
  const runWithLogin = useRequireLogin();
  const {
    data: allReviews,
    isError: hasReviewsError,
    refetch: refetchReviews,
  } = useReviews(Number(placeId));
  const {
    isLoading: isLoadingBlocks,
    hasError: hasBlocksError,
    refetch: refetchBlocks,
    isBlocked,
  } = useBlockedMembers();
  // 차단한 회원의 후기는 숨깁니다. 차단 목록을 받는 동안은 후기도 받는 중으로 보여 줍니다.
  const reviews = isLoadingBlocks
    ? undefined
    : allReviews?.filter(review => !isBlocked(review.member_id));
  const { reportTarget, openReport, closeReport, blockAuthor } =
    useReportMenu();
  const { mutate: createReview, isPending: isCreatingReview } = useCreateReview(
    Number(placeId),
  );
  const { mutate: updateReview, isPending: isUpdatingReview } = useUpdateReview(
    Number(placeId),
  );
  const { mutate: deleteReview, isPending: isDeletingReview } =
    useDeleteReview();
  // 수정 중인 리뷰. null 이면 새로 씁니다.
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  // 리뷰 창을 열 때마다 올립니다. 늦게 끝난 저장이 다른 창을 닫지 않게 합니다.
  const reviewSheetIdRef = useRef(0);
  const [openSheet, setOpenSheet] = useState<'REVIEW' | 'VOTE' | 'DAY' | null>(
    null,
  );
  // 로그인이 끊기면 열린 창을 닫습니다. (다시 로그인해도 저절로 열리지 않게)
  if (!isLoggedIn && openSheet !== null) setOpenSheet(null);

  if (fetchedPlace === undefined) {
    return (
      <View style={styles.center}>
        {isPlaceLoading ? (
          <ActivityIndicator color={Colors.blue} />
        ) : (
          <>
            <AppText style={styles.empty}>
              {isPlaceError
                ? '장소를 불러오지 못했어요.'
                : '장소를 찾을 수 없어요.'}
            </AppText>
            {isPlaceError && (
              <Button
                title="다시 불러오기"
                variant="outline"
                onPress={() => void refetchPlace()}
              />
            )}
            <Button title="뒤로 가기" onPress={onClose} />
          </>
        )}
      </View>
    );
  }

  const place = toPlace(fetchedPlace);
  const categoryId = fetchedPlace.category_id;
  const { place_id, place_name: placeName } = place;
  // 북마크 목록을 받기 전(또는 받지 못함)에는 '북마크 안 함'과 구분합니다.
  // 모르는 채로 누르면 이미 북마크한 장소에 추가 요청을 보내기 때문에, 받은 뒤에만 켜고 끕니다.
  const isBookmarkLoaded = bookmarks !== undefined;
  const isBookmarked =
    bookmarks?.some(bookmark => bookmark.place_id === place_id) ?? false;
  // 목록을 처음 받는 데 실패했으면 버튼이 다시 불러오기가 됩니다.
  const isBookmarkRetry = !isBookmarkLoaded && hasBookmarksError;
  const days = courses === undefined ? [] : getCourseDays(courses, place_id);
  const isSelected = selectedPlaceIds?.includes(place_id) ?? false;
  const categoryLabel = getCategoryLabel(place.category_code);
  const placeDetail = place.place_detail;
  // 값이 있는 항목만 '이름 : 값' 한 줄씩 보여 줍니다.
  const infoRows = [
    { label: '운영 시간', value: placeDetail?.open_time ?? null },
    { label: '휴무일', value: placeDetail?.rest_date ?? null },
    ...(placeDetail?.extras ?? []),
  ].filter(row => row.value !== null && row.value !== '');

  /**
   * 투표 하단 창의 [투표 올리기]: 이 장소의 찬반 투표를 만들고 투표 화면으로 갑니다.
   * 실패하면 안내만 띄우고(useCreateVote) 하단 창과 입력값은 그대로 둡니다.
   */
  function handleCreateVote({ title, description, endAt }: PlaceVoteInput) {
    if (tripId === undefined || isCreatingVote) return;
    createVote(
      {
        title,
        vote_type: 'PROS_CONS',
        ...(description !== '' && { description }),
        place_id: Number(placeId),
        end_at: endAt,
        allow_multiple: false,
      },
      {
        onSuccess: () => {
          setOpenSheet(null);
          router.push({
            pathname: '/trips/[tripId]/votes',
            params: { tripId },
          });
        },
      },
    );
  }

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

  function openReviewSheet(review: Review | null) {
    reviewSheetIdRef.current += 1;
    setEditingReview(review);
    setOpenSheet('REVIEW');
  }

  /** 실패하면 안내만 띄우고 하단 창과 입력값은 그대로 둡니다. */
  function handleSubmitReview(body: CreateReviewRequest) {
    if (isCreatingReview || isUpdatingReview) return;
    const sheetId = reviewSheetIdRef.current;
    const callbacks = {
      // 저장을 시작한 리뷰 창이 아직 열려 있을 때만 닫습니다.
      onSuccess: () => {
        if (reviewSheetIdRef.current !== sheetId) return;
        setOpenSheet(current => (current === 'REVIEW' ? null : current));
      },
      onError: (error: Error) =>
        Alert.alert('후기를 저장하지 못했어요', error.message),
    };
    if (editingReview === null) {
      createReview(body, callbacks);
    } else {
      updateReview({ reviewId: editingReview.review_id, body }, callbacks);
    }
  }

  function handlePressDeleteReview(reviewId: number) {
    if (isDeletingReview) return;
    Alert.alert('후기 삭제', '이 후기를 삭제할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '삭제',
        style: 'destructive',
        onPress: () =>
          deleteReview(reviewId, {
            onError: error =>
              Alert.alert('후기를 삭제하지 못했어요', error.message),
          }),
      },
    ]);
  }

  return (
    <View style={styles.screen}>
      {withGesture(
        scrollGesture,
        <ScrollView
          scrollEnabled={isScrollEnabled}
          // 시트 안에서는 맨 위에서 튕기지 않아야, 아래로 끄는 동작이 시트를 내리는 것으로 보입니다.
          bounces={!isInSheet}
          overScrollMode={isInSheet ? 'never' : 'auto'}
          scrollEventThrottle={16}
          onScroll={event =>
            onScrollOffsetChange?.(event.nativeEvent.contentOffset.y)
          }
        >
          {!isInSheet && (
            <View style={styles.mapArea}>
              <PlaceMap
                places={[
                  {
                    id: String(place.place_id),
                    latitude: place.y,
                    longitude: place.x,
                  },
                ]}
                // 헤더가 없어 지도가 상태 표시줄 뒤까지 올라갑니다.
                logoTop={insets.top}
              />
            </View>
          )}

          <View style={styles.body}>
            <View style={styles.summary}>
              <View style={styles.tags}>
                {categoryLabel !== null && (
                  <CategoryTag label={categoryLabel} />
                )}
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
              {infoRows.map(row => (
                <View key={row.label} style={styles.infoRow}>
                  <AppText style={[styles.info, styles.infoLabel]}>
                    {row.label}
                  </AppText>
                  <AppText style={[styles.info, styles.infoValue]}>
                    {row.value}
                  </AppText>
                </View>
              ))}
              {placeDetail?.overview != null && (
                <AppText style={styles.overview}>
                  {placeDetail.overview}
                </AppText>
              )}
              <PlaceSourceCredit
                source={fetchedPlace.source}
                hasPhoto={Boolean(fetchedPlace.image_url)}
              />
            </View>

            {/* 사진이 없으면(빈 문자열 포함) 영역을 아예 두지 않습니다. */}
            {place.image_url ? (
              <PlacePhoto
                key={place.image_url}
                uri={place.image_url}
                placeName={place.place_name}
              />
            ) : null}

            <View>
              <View style={styles.reviewHeader}>
                <AppText accessibilityRole="header" style={styles.reviewTitle}>
                  후기
                </AppText>
                <PressableScale
                  accessibilityRole="button"
                  onPress={() => runWithLogin(() => openReviewSheet(null))}
                >
                  <View style={styles.writeButton}>
                    <AppText style={styles.writeLabel}>후기 쓰기</AppText>
                  </View>
                </PressableScale>
              </View>
              {hasBlocksError &&
                reviews !== undefined &&
                reviews.length > 0 && (
                  <View style={styles.blocksNotice}>
                    <BlocksErrorNotice onRetry={() => void refetchBlocks()} />
                  </View>
                )}
              {reviews === undefined ? (
                hasReviewsError ? (
                  <PressableScale
                    feedback="fade"
                    accessibilityRole="button"
                    onPress={() => void refetchReviews()}
                  >
                    <AppText style={styles.empty}>
                      후기를 불러오지 못했어요. 눌러서 다시 불러오기
                    </AppText>
                  </PressableScale>
                ) : (
                  <ActivityIndicator color={Colors.blue} />
                )
              ) : reviews.length === 0 ? (
                <AppText style={styles.empty}>아직 후기가 없어요.</AppText>
              ) : (
                reviews.map(review => {
                  // 수정·삭제는 작성자 본인에게만, 신고·차단은 다른 사람에게만 보입니다.
                  const isMine = review.member_id === memberId;
                  return (
                    <ReviewItem
                      key={review.review_id}
                      review={review}
                      onEdit={
                        isMine ? () => openReviewSheet(review) : undefined
                      }
                      onDelete={
                        isMine
                          ? () => handlePressDeleteReview(review.review_id)
                          : undefined
                      }
                      onReport={
                        isMine
                          ? undefined
                          : () =>
                              openReport({
                                target_type: 'REVIEW',
                                target_id: review.review_id,
                              })
                      }
                      onBlock={
                        isMine
                          ? undefined
                          : () =>
                              blockAuthor({
                                memberId: review.member_id,
                                nickname: review.nickname,
                              })
                      }
                    />
                  );
                })
              )}
            </View>
          </View>
        </ScrollView>,
      )}

      <SafeAreaView style={styles.footer} edges={['bottom']}>
        {tripId !== undefined && (
          <View style={styles.footerRow}>
            <PressableScale
              feedback="fade"
              accessibilityRole="button"
              accessibilityLabel={
                isBookmarkRetry
                  ? '북마크 다시 불러오기'
                  : isBookmarked
                    ? '북마크 해제'
                    : '북마크'
              }
              accessibilityState={{
                selected: isBookmarked,
                disabled: !isBookmarkLoaded && !isBookmarkRetry,
              }}
              disabled={
                isBookmarkRetry ? isFetchingBookmarks : !isBookmarkLoaded
              }
              onPress={() =>
                isBookmarkRetry
                  ? void refetchBookmarks()
                  : toggleBookmark({ placeId: place_id, isBookmarked })
              }
            >
              <View
                style={[
                  styles.bookmarkButton,
                  !isBookmarkLoaded && styles.bookmarkButtonUnknown,
                ]}
              >
                <Pin
                  size={FontSize.lg}
                  color={Colors.blue}
                  fill={isBookmarked ? Colors.blue : 'none'}
                />
              </View>
            </PressableScale>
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
                        // 실패하면 안내합니다("가득"이 옛 값일 수 있음을 알 수 있게).
                        void refetchCoursesOrAlert(refetchCourses);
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
      {!isInSheet && (
        <SafeAreaView
          style={styles.backOverlay}
          edges={['top']}
          pointerEvents="box-none"
        >
          <PressableScale
            feedback="fade"
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
            containerStyle={styles.backArea}
            onPress={onClose}
          >
            <View style={styles.backButton}>
              <ChevronLeft size={FontSize.lg} color={Colors.textSecondary} />
            </View>
          </PressableScale>
        </SafeAreaView>
      )}

      {openSheet === 'REVIEW' && (
        <ReviewSheet
          placeName={place.place_name}
          categoryId={categoryId}
          review={editingReview ?? undefined}
          isSubmitting={isCreatingReview || isUpdatingReview}
          onSubmit={handleSubmitReview}
          onClose={() => setOpenSheet(null)}
        />
      )}
      {reportTarget !== null && (
        <ReportSheet target={reportTarget} onClose={closeReport} />
      )}
      {openSheet === 'DAY' && courses !== undefined && (
        // 같은 날 같은 장소를 여러 번 담을 수 있으므로 이미 담긴 일차도 고를 수 있습니다.
        <DayPickerSheet
          placeName={place.place_name}
          days={courses}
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
          isSubmitting={isCreatingVote}
          onSubmit={handleCreateVote}
          onClose={() => setOpenSheet(null)}
        />
      )}
    </View>
  );
}

/** 제스처를 받았을 때만 감쌉니다. 장소 상세 화면에는 시트가 없어 그대로 둡니다. */
function withGesture(
  gesture: ComposedGesture | undefined,
  children: ReactElement,
) {
  if (gesture === undefined) return children;
  return <GestureDetector gesture={gesture}>{children}</GestureDetector>;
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
  infoRow: { flexDirection: 'row', gap: Spacing.md },
  infoLabel: { width: 64, color: Colors.textSecondary },
  infoValue: { flex: 1 },
  overview: {
    fontSize: FontSize.sm,
    lineHeight: FontSize.sm * 1.5,
    color: Colors.black,
  },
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
  blocksNotice: { marginTop: Spacing.sm },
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
  // 북마크 여부를 아직 모를 때(받는 중·실패) 흐리게 보입니다.
  bookmarkButtonUnknown: { opacity: 0.4 },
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
