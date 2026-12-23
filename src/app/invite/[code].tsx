import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { getJoinErrorMessage } from '@/components/trip/join-error-message';
import { getTripSchedule } from '@/components/trip/trip-schedule';
import { TripSummaryCard } from '@/components/trip/trip-summary-card';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useRequireLogin } from '@/hooks/use-login-guard';
import { useInviteTrip, useJoinTrip } from '@/hooks/use-trip';

/** 초대 링크로 들어온 화면. 여행을 확인하고 참여합니다. */
export default function InviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const inviteCode = code.toUpperCase();
  const runWithLogin = useRequireLogin();
  const { data: trip, error: loadError, refetch } = useInviteTrip(inviteCode);
  const { mutate, isPending, error: joinError } = useJoinTrip();

  // 로그인하지 않았으면 참여 대신 로그인 안내를 띄웁니다.
  const handleJoin = () =>
    runWithLogin(() =>
      mutate(
        { invitation_code: inviteCode },
        {
          onSuccess: tripId => {
            router.replace({
              pathname: '/trips/[tripId]/course',
              params: { tripId: String(tripId) },
            });
          },
        },
      ),
    );

  const renderTrip = () => {
    if (trip) {
      return (
        <TripSummaryCard
          tripName={trip.trip_name}
          {...getTripSchedule(trip.start_date, trip.end_date)}
        >
          <View style={styles.actions}>
            <Button
              title={isPending ? '참여하는 중...' : '참여하기'}
              disabled={isPending}
              onPress={handleJoin}
            />
            {joinError ? (
              <AppText accessibilityRole="alert" style={styles.error}>
                {getJoinErrorMessage(joinError)}
              </AppText>
            ) : null}
          </View>
        </TripSummaryCard>
      );
    }
    if (loadError) {
      return (
        <>
          <AppText accessibilityRole="alert" style={styles.error}>
            {getJoinErrorMessage(loadError)}
          </AppText>
          <Button
            title="다시 불러오기"
            variant="secondary"
            onPress={() => void refetch()}
          />
        </>
      );
    }
    return <ActivityIndicator color={Colors.textSecondary} />;
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <View style={styles.content}>
        <AppText accessibilityRole="header" style={styles.title}>
          여행에 초대받았어요
        </AppText>
        {renderTrip()}
        <Button
          title="홈으로 돌아가기"
          variant="secondary"
          onPress={() => router.dismissTo('/')}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  content: { padding: Spacing.md, gap: Spacing.md },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  actions: { gap: Spacing.sm },
  error: { fontSize: FontSize.sm, color: Colors.danger },
});
