import { useEffect, useSyncExternalStore } from 'react';

import { useAuthStore } from '@/stores/auth-store';
import { useLoginPreferenceStore } from '@/stores/login-preference-store';

function subscribePreference(onChange: () => void) {
  return useLoginPreferenceStore.persist.onFinishHydration(onChange);
}

function isPreferenceHydrated() {
  return useLoginPreferenceStore.persist.hasHydrated();
}

/** 저장된 로그인 정보를 다 읽었는지 알려줍니다. 읽기 전에는 로그인 여부를 알 수 없습니다. */
export function useStoresHydrated() {
  const hydrate = useAuthStore(state => state.hydrate);
  const isAuthHydrated = useAuthStore(state => state.isHydrated);
  const isPreferenceReady = useSyncExternalStore(
    subscribePreference,
    isPreferenceHydrated,
    isPreferenceHydrated,
  );

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return isAuthHydrated && isPreferenceReady;
}
