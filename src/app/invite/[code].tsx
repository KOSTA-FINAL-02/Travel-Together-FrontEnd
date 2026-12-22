import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { Button } from '@/components/button';
import { getJoinErrorMessage } from '@/components/trip/join-error-message';
import { Colors, FontSize, Radius, Spacing } from '@/constants/theme';
import { useJoinTrip } from '@/hooks/use-trip';
import { useAuthStore } from '@/stores/auth-store';

/** 초대 링크로 들어온 화면. 코드를 확인하고 여행에 참여합니다. */
export default function InviteScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const inviteCode = code.toUpperCase();
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  const { mutate, isPending, error } = useJoinTrip();

  const handleJoin = () => {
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
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <View style={styles.content}>
        <AppText accessibilityRole="header" style={styles.title}>
          여행에 초대받았어요
        </AppText>
        <View style={styles.codeBox}>
          <AppText selectable style={styles.code}>
            {inviteCode}
          </AppText>
        </View>
        {isLoggedIn ? (
          <Button
            title={isPending ? '참여하는 중...' : '참여하기'}
            disabled={isPending}
            onPress={handleJoin}
          />
        ) : (
          <>
            <AppText style={styles.description}>
              로그인한 뒤 초대 메시지의 버튼을 다시 눌러 주세요.
            </AppText>
            <Button title="로그인" onPress={() => router.push('/login')} />
          </>
        )}
        {error ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {getJoinErrorMessage(error)}
          </AppText>
        ) : null}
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
  description: { fontSize: FontSize.body, color: Colors.textSecondary },
  codeBox: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
    borderRadius: Radius.md,
    backgroundColor: Colors.highlight,
  },
  code: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    letterSpacing: 2,
    color: Colors.text,
  },
  error: { fontSize: FontSize.sm, color: Colors.danger },
});
