import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/app-text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuthStore } from '@/stores/auth-store';
import { EmptyTripCard } from '@/components/trip/empty-trip-card';
import { NewTripCard } from '@/components/trip/new-trip-card';
import { NoticeSection } from '@/components/trip/notice-section';
import { UpcomingTripCard } from '@/components/trip/upcoming-trip-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';

// TODO: 홈 API 가 생기면 useQuery 로 바꾸고, 여행이 없는 화면도 함께 만듭니다.
const SAMPLE_HOME = {
  destination: '제주',
  daysLeft: 16,
  trip: {
    tripId: '1',
    tripName: '제주 3박 4일 우정여행',
    dDay: 7,
    start: { date: '12.18', weekday: '목요일' },
    end: { date: '12.21', weekday: '일요일' },
    memberCount: 4,
  },
  notices: [
    {
      id: 'vote',
      title: 'DAY 2 오후 장소 투표',
      description: '에\n아직 참여하지 않았어요',
      href: {
        pathname: '/trips/[tripId]/votes',
        params: { tripId: '1' },
      },
    },
  ],
} as const;

export default function HomeScreen() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  const nickname = useAuthStore(state => state.nickname);
  const { destination, daysLeft, trip, notices } = SAMPLE_HOME;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <AppText style={styles.brand}>Travel Together</AppText>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        {isLoggedIn ? (
          <>
            <AppText accessibilityRole="header" style={styles.greeting}>
              {nickname}님, {destination}까지{'\n'}
              {daysLeft}일 남았어요
            </AppText>
            <UpcomingTripCard {...trip} />
            <NoticeSection notices={[...notices]} />
            <NewTripCard />
          </>
        ) : (
          <>
            <AppText accessibilityRole="header" style={styles.greeting}>
              새로운 여행을{'\n'}시작해보세요
            </AppText>
            <EmptyTripCard />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  header: {
    height: 50,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  brand: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.brand },
  content: { padding: Spacing.md, gap: Spacing.lg },
  greeting: {
    fontSize: FontSize.xl,
    lineHeight: 32,
    fontWeight: '700',
    color: Colors.text,
  },
});
