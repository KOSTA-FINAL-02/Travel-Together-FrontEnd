import { router } from 'expo-router';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BottomTabFadeView } from '@/components/bottom-tab-fade-view';
import { Button } from '@/components/button';
import { MyPageContent } from '@/components/member/my-page-content';
import { Colors, FontSize, Spacing } from '@/constants/theme';
import { useLogout } from '@/hooks/use-member';
import { useAuthStore } from '@/stores/auth-store';

export default function MyScreen() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  const memberId = useAuthStore(state => state.memberId);
  const nickname = useAuthStore(state => state.nickname);

  const logout = useLogout();

  async function handleLogout() {
    const erasing = logout();
    // 비어 있는 마이페이지가 남지 않게, 기기의 기록을 지우는 것을 기다리지 않고 홈으로 갑니다.
    router.navigate('/');
    if (!(await erasing)) {
      Alert.alert(
        '로그아웃했어요',
        '기기에 저장된 로그인 정보를 지우지 못했어요. 앱을 다시 열면 로그인이 유지될 수 있어요.',
      );
    }
  }

  function confirmLogout() {
    Alert.alert('로그아웃', '로그아웃할까요?', [
      { text: '취소', style: 'cancel' },
      {
        text: '로그아웃',
        style: 'destructive',
        onPress: () => void handleLogout(),
      },
    ]);
  }

  // 로그인이 끊기면(재발급 실패 등) 이 화면이 보입니다. 로그아웃 상태에서 탭을 누르는 것은 탭 바에서 막습니다.
  if (!isLoggedIn) {
    return (
      <BottomTabFadeView>
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <View style={styles.content}>
            <AppText style={styles.title}>로그인이 필요해요</AppText>
            <Button title="로그인" onPress={() => router.push('/login')} />
          </View>
        </SafeAreaView>
      </BottomTabFadeView>
    );
  }

  return (
    <BottomTabFadeView>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.header}>
          <AppText accessibilityRole="header" style={styles.headerTitle}>
            마이페이지
          </AppText>
        </View>
        {memberId !== null && nickname !== null ? (
          <MyPageContent
            memberId={memberId}
            nickname={nickname}
            onLogout={confirmLogout}
          />
        ) : null}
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
  headerTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  content: { padding: Spacing.md, gap: Spacing.md },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
});
