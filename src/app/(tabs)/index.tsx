import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BottomTabFadeView } from '@/components/bottom-tab-fade-view';
import { HomeTripList } from '@/components/trip/home-trip-list';
import { TripGuestIntro } from '@/components/trip/trip-guest-intro';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/stores/auth-store';

export default function HomeScreen() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);

  return (
    <BottomTabFadeView>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <AppText style={styles.brand}>Travel Together</AppText>
        </View>
        {isLoggedIn ? <HomeTripList /> : <TripGuestIntro />}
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
});
