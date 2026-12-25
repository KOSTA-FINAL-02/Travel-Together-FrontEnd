import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { FadeInView } from '@/components/fade-in-view';
import { EmptyTripCard } from '@/components/trip/empty-trip-card';
import { JoinTripCard } from '@/components/trip/join-trip-card';
import { JoinTripSheet } from '@/components/trip/join-trip-sheet';
import { NewTripCard } from '@/components/trip/new-trip-card';
import { NoticeSection } from '@/components/trip/notice-section';
import {
  getDaysSinceEnd,
  getHomeTrip,
  getTripSchedule,
} from '@/components/trip/trip-schedule';
import { TripListSkeleton } from '@/components/trip/trip-list-skeleton';
import { UpcomingTripCard } from '@/components/trip/upcoming-trip-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useRefreshTripsOnFocus, useTrips } from '@/hooks/use-trip';
import { useAuthStore } from '@/stores/auth-store';
import type { TripListItem } from '@/types/trip';

/** 두 줄 인사말의 높이 */
const GREETING_HEIGHT = 64;

/** 홈에 보여주는 여행을 기준으로 한 인사말. 닉네임 다음 줄에 씁니다. */
function getGreeting(trip: TripListItem | undefined) {
  if (!trip) return '새로운 여행을 시작해 보세요';

  const { dDay, start } = getTripSchedule(trip.start_date, trip.end_date);
  // 지역이 아니라 입력한 여행 이름으로 부릅니다. 이름 끝 글자에 따라 달라지는 조사는 붙이지 않습니다.
  const tripName = trip.trip_name;

  if (trip.status === 'COMPLETED' && trip.end_date !== null) {
    return `${tripName} 다녀온 지 ${getDaysSinceEnd(trip.end_date)}일 됐어요`;
  }
  if (dDay === 0) return `${tripName} 오늘 떠나요`;
  if (dDay !== undefined) return `${tripName}까지 ${dDay}일 남았어요`;
  if (start) return `${tripName} 즐기는 중이에요`;
  return `${tripName} 준비해 볼까요`;
}

/** 로그인한 사람의 홈. 내 여행 중 하나만 보여주고, 전체는 여행 탭에서 봅니다. */
export function HomeTripList() {
  const nickname = useAuthStore(state => state.nickname);
  const insets = useSafeAreaInsets();
  const { data, isPending, isError, error, refetch, isRefetching } = useTrips();
  // 자리를 보여 준 뒤에만 내용이 서서히 나타납니다.
  const [wasLoading] = useState(isPending);
  const [isJoining, setIsJoining] = useState(false);
  const { isPulling, handleRefresh } = usePullToRefresh(refetch);
  // 홈 탭은 닫히지 않으므로, 다시 보일 때마다 받아 다른 구성원이 바꾼 여행 이름·날짜를 맞춥니다.
  useRefreshTripsOnFocus();

  if (isPending) {
    return <TripListSkeleton titleHeight={GREETING_HEIGHT} hasSingleCard />;
  }

  // 받아 둔 목록이 없을 때만 오류 화면이 목록을 대신합니다.
  // 목록이 있으면 재조회가 실패해도 목록·참여 창을 그대로 두고 위에 안내만 합니다.
  if (isError && data === undefined) {
    return (
      <View style={styles.center}>
        <AppText accessibilityRole="alert" style={styles.error}>
          {error.message}
        </AppText>
        <Button
          title="다시 불러오기"
          variant="secondary"
          onPress={() => void refetch()}
        />
      </View>
    );
  }

  const homeTrip = getHomeTrip(data ?? []);

  return (
    <FadeInView isAnimated={wasLoading} style={styles.screen}>
      <FlatList
        data={homeTrip ? [homeTrip] : []}
        keyExtractor={trip => String(trip.trip_id)}
        contentContainerStyle={[
          styles.content,
          // 하단 탭 바에 마지막 요소가 가리지 않게 그만큼 더 스크롤합니다.
          { paddingBottom: Spacing.md + insets.bottom },
        ]}
        refreshing={isPulling}
        onRefresh={handleRefresh}
        ListHeaderComponent={
          <View style={styles.header}>
            {isError ? (
              <View style={styles.refreshError}>
                <AppText accessibilityRole="alert" style={styles.error}>
                  목록을 새로 불러오지 못했어요. {error.message}
                </AppText>
                <Button
                  title={isRefetching ? '다시 불러오는 중…' : '다시 불러오기'}
                  variant="secondary"
                  disabled={isRefetching}
                  onPress={() => void refetch()}
                />
              </View>
            ) : null}
            <AppText accessibilityRole="header" style={styles.greeting}>
              {`${nickname ?? ''}님\n${getGreeting(homeTrip)}`}
            </AppText>
          </View>
        }
        renderItem={({ item }) => (
          <UpcomingTripCard
            tripId={String(item.trip_id)}
            tripName={item.trip_name}
            members={item.trip_members}
            {...getTripSchedule(item.start_date, item.end_date)}
          />
        )}
        ListFooterComponent={
          <View style={styles.footer}>
            <NoticeSection />
            {homeTrip ? <NewTripCard /> : <EmptyTripCard />}
            <JoinTripCard onPress={() => setIsJoining(true)} />
          </View>
        }
      />
      {/* 창은 목록 밖에 둡니다. 안드로이드의 FlatList 는 화면 밖으로 밀린 항목을 떼어내므로,
          목록 안에 두면 키보드가 올라올 때 창이 닫혔다 다시 떠 입력할 수 없습니다. */}
      {isJoining && <JoinTripSheet onClose={() => setIsJoining(false)} />}
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  error: {
    fontSize: FontSize.body,
    color: Colors.errorText,
    textAlign: 'center',
  },
  content: { padding: Spacing.md, gap: Spacing.lg },
  header: { gap: Spacing.md },
  refreshError: { gap: Spacing.sm },
  footer: { gap: Spacing.md },
  greeting: {
    fontSize: FontSize.xl,
    lineHeight: 32,
    fontWeight: '700',
    color: Colors.text,
  },
});
