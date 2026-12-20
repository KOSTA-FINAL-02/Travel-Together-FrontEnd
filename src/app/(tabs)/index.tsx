import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { EmptyTripCard } from '@/components/trip/empty-trip-card';
import { JoinTripCard } from '@/components/trip/join-trip-card';
import { HomeTripList } from '@/components/trip/home-trip-list';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/stores/auth-store';

export default function HomeScreen() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <AppText style={styles.brand}>Travel Together</AppText>
      </View>
      {isLoggedIn ? (
        <HomeTripList />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <AppText accessibilityRole="header" style={styles.greeting}>
            새로운 여행을{'\n'}시작해보세요
          </AppText>
          <EmptyTripCard />
          <JoinTripCard />
        </ScrollView>
      )}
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
