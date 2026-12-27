import { useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BottomTabFadeView } from '@/components/bottom-tab-fade-view';
import { Button } from '@/components/button';
import { FadeInView } from '@/components/fade-in-view';
import { EmptyTripCard } from '@/components/trip/empty-trip-card';
import {
  getCompletedTrips,
  getTripSchedule,
  getUpcomingTrips,
} from '@/components/trip/trip-schedule';
import { TripListSkeleton } from '@/components/trip/trip-list-skeleton';
import { UpcomingTripCard } from '@/components/trip/upcoming-trip-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useRefreshTripsOnFocus, useTrips } from '@/hooks/use-trip';
import { usePullToRefresh } from '@/hooks/use-pull-to-refresh';
import { useAuthStore } from '@/stores/auth-store';

export default function TripsScreen() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);

  return (
    <BottomTabFadeView>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <AppText accessibilityRole="header" style={styles.title}>
            여행
          </AppText>
        </View>
        {isLoggedIn ? <TripSections /> : <TripGuestStart />}
      </SafeAreaView>
    </BottomTabFadeView>
  );
}

/** 로그인하기 전. 누르면 로그인 안내를 띄웁니다. */
function TripGuestStart() {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.guestContent,
        // 하단 탭 바에 마지막 요소가 가리지 않게 그만큼 더 스크롤합니다.
        { paddingBottom: Spacing.md + insets.bottom },
      ]}
    >
      <EmptyTripCard />
    </ScrollView>
  );
}

/** 내 여행 전체. 다가오는 여행과 다녀온 여행을 나눠 보여줍니다. */
function TripSections() {
  const { data, isPending, isError, error, refetch } = useTrips();
  // 자리를 보여 준 뒤에만 내용이 서서히 나타납니다.
  const [wasLoading] = useState(isPending);
  // 여행 탭은 닫히지 않으므로, 다시 보일 때마다 받아 다른 구성원이 바꾼 여행 이름·날짜를 맞춥니다.
  useRefreshTripsOnFocus();
  const { isPulling, handleRefresh } = usePullToRefresh(refetch);
  const insets = useSafeAreaInsets();

  if (isPending) {
    return <TripListSkeleton titleHeight={FontSize.xl} />;
  }

  // 받아 둔 목록이 없을 때만 오류 화면이 목록을 대신합니다.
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

  const trips = data ?? [];
  const sections = [
    { title: '다가오는 여행', data: getUpcomingTrips(trips) },
    { title: '다녀온 여행', data: getCompletedTrips(trips) },
  ].filter(section => section.data.length > 0);

  return (
    <FadeInView isAnimated={wasLoading} style={styles.list}>
      <SectionList
        sections={sections}
        keyExtractor={trip => String(trip.trip_id)}
        contentContainerStyle={[
          styles.content,
          // 하단 탭 바에 마지막 요소가 가리지 않게 그만큼 더 스크롤합니다.
          { paddingBottom: Spacing.md + insets.bottom },
        ]}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl refreshing={isPulling} onRefresh={handleRefresh} />
        }
        ListHeaderComponent={
          isError ? (
            <View style={styles.refreshError}>
              <AppText accessibilityRole="alert" style={styles.error}>
                목록을 새로 불러오지 못했어요. {error.message}
              </AppText>
            </View>
          ) : undefined
        }
        renderSectionHeader={({ section }) => (
          <AppText accessibilityRole="header" style={styles.sectionTitle}>
            {section.title}
          </AppText>
        )}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <UpcomingTripCard
              tripId={String(item.trip_id)}
              tripName={item.trip_name}
              members={item.trip_members}
              {...getTripSchedule(item.start_date, item.end_date)}
            />
          </View>
        )}
        ListEmptyComponent={
          <AppText style={styles.guide}>
            아직 여행이 없어요. 홈에서 새 여행을 시작해 보세요.
          </AppText>
        }
      />
    </FadeInView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  header: {
    height: 50,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  guestContent: { padding: Spacing.md },
  list: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  guide: {
    textAlign: 'center',
    fontSize: FontSize.body,
    color: Colors.textSecondary,
  },
  error: {
    fontSize: FontSize.body,
    color: Colors.errorText,
    textAlign: 'center',
  },
  refreshError: { paddingBottom: Spacing.md },
  content: { padding: Spacing.md },
  sectionTitle: {
    paddingVertical: Spacing.sm,
    fontSize: FontSize.title,
    fontWeight: '700',
    color: Colors.text,
  },
  item: { paddingBottom: Spacing.md },
});
