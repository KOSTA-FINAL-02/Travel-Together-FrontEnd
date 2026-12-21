import { router, useFocusEffect } from 'expo-router';
import { useRef } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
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

  function handleOpenLogin() {
    // 자동 이동과 같이, 돌아왔을 때 다시 로그인 화면으로 보내지 않게 표시합니다.
    isFromLogin.current = true;
    router.push('/login');
  }

  async function handleLogout() {
    const isErased = await logout();
    if (!isErased) {
      Alert.alert(
        '로그아웃했어요',
        '기기에 저장된 로그인 정보를 지우지 못했어요. 앱을 다시 열면 로그인이 유지될 수 있어요.',
      );
    }
  }

  const isFromLogin = useRef(false);

  // 이 탭을 열면 로그인 화면으로 보냅니다.
  // 로그인 화면에서 뒤로 돌아온 때는 다시 보내지 않고 아래 안내를 보여줍니다.
  useFocusEffect(() => {
    if (isLoggedIn) {
      isFromLogin.current = false;
      return;
    }
    if (isFromLogin.current) {
      isFromLogin.current = false;
      return;
    }
    isFromLogin.current = true;
    router.push('/login');
  });

  if (!isLoggedIn) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.content}>
          <AppText style={styles.title}>로그인이 필요해요</AppText>
          <Button title="로그인" onPress={handleOpenLogin} />
        </View>
      </SafeAreaView>
    );
  }

  return (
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
          onLogout={() => void handleLogout()}
        />
      ) : null}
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
  headerTitle: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
  content: { padding: Spacing.md, gap: Spacing.md },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.text },
});
