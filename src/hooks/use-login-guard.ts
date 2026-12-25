import { router, type Href } from 'expo-router';
import { Alert } from 'react-native';

import { useAuthStore } from '@/stores/auth-store';

/**
 * 로그인이 필요한 동작을 실행할 때 씁니다.
 * 로그인하지 않았다면 실행하지 않고 로그인 안내를 띄웁니다.
 */
export function useRequireLogin() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);

  return function runWithLogin(action: () => void) {
    if (isLoggedIn) {
      action();
      return;
    }
    Alert.alert('로그인이 필요해요', '로그인하고 이용해 주세요.', [
      { text: '취소', style: 'cancel' },
      { text: '로그인', onPress: () => router.push('/login') },
    ]);
  };
}

/**
 * 로그인이 필요한 화면으로 이동할 때 씁니다.
 * 로그인하지 않았다면 이동하지 않고 로그인 안내를 띄웁니다.
 */
export function useLoginGuard() {
  const runWithLogin = useRequireLogin();

  return function pushWithLogin(href: Href) {
    runWithLogin(() => router.push(href));
  };
}
