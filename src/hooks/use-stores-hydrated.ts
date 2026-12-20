import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuthStore } from '@/stores/auth-store';
import { useLoginPreferenceStore } from '@/stores/login-preference-store';

/**
 * 저장된 로그인 정보를 읽는 일이 끝났는지 알려줍니다. 읽기 전에는 로그인 여부를 알 수 없습니다.
 * 읽기에 실패하거나 오래 걸려도 로그아웃 상태로 끝나므로, 앱 시작이 막히지 않습니다.
 * 이메일 환경설정은 시작에 필요하지 않아 기다리지 않습니다.
 */
export function useStoresHydrated() {
  const hydrateAuth = useAuthStore(state => state.hydrate);
  const isAuthHydrated = useAuthStore(state => state.isHydrated);
  const retryPendingErase = useAuthStore(state => state.retryPendingErase);
  const hydratePreference = useLoginPreferenceStore(state => state.hydrate);

  useEffect(() => {
    void hydrateAuth();
    void hydratePreference();
  }, [hydrateAuth, hydratePreference]);

  // 로그아웃 때 지우지 못한 기록은 앱이 다시 앞으로 올 때마다 지워 봅니다.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') void retryPendingErase();
    });
    return () => subscription.remove();
  }, [retryPendingErase]);

  return isAuthHydrated;
}
