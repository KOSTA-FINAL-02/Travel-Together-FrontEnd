import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Pin } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MOCK_PLACES, MOCK_TRIP_DAYS } from '@/api/place.mock';
import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { DayPickerSheet } from '@/components/day-picker-sheet';
import { CategoryTag } from '@/components/place/category-tag';
import { PlaceVoteSheet } from '@/components/place/place-vote-sheet';
import { ReviewItem } from '@/components/place/review-item';
import { ReviewSheet } from '@/components/place/review-sheet';
import { PlaceMap } from '@/components/place-map';
import { Colors, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import type { CategoryCode, Review } from '@/types/place';

const CATEGORY_LABELS: Record<CategoryCode, string> = {
  LODGING: '숙박',
  FESTIVAL: '축제',
  TOUR: '관광지',
  FOOD: '음식점',
  LEISURE: '레저',
  SHOP: '쇼핑',
  CAFE: '카페',
};

export default function PlaceScreen() {
  // tripId 가 있으면 여행 안에서 들어온 것입니다. 없으면(내 리뷰 등) 정보와 리뷰만 보여 줍니다.
  // day: 일차를 고르고 들어온 경우(코스, 일정 추가)
  const { placeId, tripId, day } = useLocalSearchParams<{
    placeId: string;
    tripId?: string;
    day?: string;
  }>();
  const place = MOCK_PLACES.find(item => item.place_id === Number(placeId));
  const [addedReviews, setAddedReviews] = useState<Review[]>([]);
  const [openSheet, setOpenSheet] = useState<'REVIEW' | 'VOTE' | 'DAY' | null>(
    null,
  );
  // 바꾸기 전에는 null 이고, 그동안은 장소에 담긴 일차를 보여 줍니다.
  const [changedDays, setChangedDays] = useState<number[] | null>(null);
  // 누르기 전에는 null 이고, 그동안은 장소의 북마크 값을 보여 줍니다.
  const [bookmarkChoice, setBookmarkChoice] = useState<boolean | null>(null);

  if (place === undefined) {
    return (
      <View style={styles.center}>
        <AppText style={styles.empty}>장소를 찾을 수 없어요.</AppText>
        <Button title="뒤로 가기" onPress={() => router.back()} />
      </View>
    );
  }

  const reviews = [...addedReviews, ...place.reviews];
  const isBookmarked = bookmarkChoice ?? place.is_bookmarked;
  const days = changedDays ?? place.days;
  const isInSelectedDay = days.includes(Number(day));

  function addDay(newDay: number) {
    setChangedDays([...days, newDay].sort((a, b) => a - b));
  }

  function handleAdd() {
    if (day) {
      addDay(Number(day));
    } else {
      setOpenSheet('DAY');
    }
  }

  function handleRemove() {
    setChangedDays(days.filter(item => item !== Number(day)));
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
              <CategoryTag label={CATEGORY_LABELS[place.category_code]} />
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
              onPress={() => setBookmarkChoice(!isBookmarked)}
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
              <View style={styles.footerButton}>
                <Button
                  title={
                    !day
                      ? '일정 추가'
                      : isInSelectedDay
                        ? `${day}일차에서 제거`
                        : `${day}일차에 추가`
                  }
                  variant={isInSelectedDay ? 'muted' : 'primary'}
                  size="lg"
                  onPress={isInSelectedDay ? handleRemove : handleAdd}
                />
              </View>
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
      {openSheet === 'DAY' && (
        <DayPickerSheet
          placeName={place.place_name}
          days={MOCK_TRIP_DAYS.filter(item => !days.includes(item))}
          onSubmit={picked => {
            addDay(picked);
            setOpenSheet(null);
          }}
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
