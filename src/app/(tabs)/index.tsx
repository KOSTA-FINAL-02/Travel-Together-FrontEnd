import { ScrollView, StyleSheet, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BottomTabFadeView } from '@/components/bottom-tab-fade-view';
import { EmptyTripCard } from '@/components/trip/empty-trip-card';
import { JoinTripCard } from '@/components/trip/join-trip-card';
import { HomeTripList } from '@/components/trip/home-trip-list';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useRequireLogin } from '@/hooks/use-login-guard';
import { useAuthStore } from '@/stores/auth-store';

export default function HomeScreen() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  const insets = useSafeAreaInsets();
  const requireLogin = useRequireLogin();

  return (
    <BottomTabFadeView>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <AppText style={styles.brand}>Travel Together</AppText>
        </View>
        {isLoggedIn ? (
          <HomeTripList />
        ) : (
          <ScrollView
            contentContainerStyle={[
              styles.content,
              // 하단 탭 바에 마지막 요소가 가리지 않게 그만큼 더 스크롤합니다.
              { paddingBottom: Spacing.md + insets.bottom },
            ]}
          >
            <AppText accessibilityRole="header" style={styles.greeting}>
              새로운 여행을{'\n'}시작해 보세요
            </AppText>
            <EmptyTripCard />
            {/* 로그인 전이라 코드 입력 창 대신 로그인 안내만 띄웁니다. */}
            <JoinTripCard onPress={() => requireLogin(() => {})} />
          </ScrollView>
        )}
      </SafeAreaView>
    </BottomTabFadeView>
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
