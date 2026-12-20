import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { secureStorage } from '@/stores/secure-storage';

type Auth = {
  accessToken: string;
  memberId: number;
  nickname: string;
  /** 켜져 있으면 앱을 다시 켜도 로그인이 유지됩니다. */
  isAutoLogin: boolean;
};

type AuthState = {
  accessToken: string | null;
  memberId: number | null;
  nickname: string | null;
  isAutoLogin: boolean;
  setAuth: (auth: Auth) => void;
  clearAuth: () => void;
};

const EMPTY_AUTH = {
  accessToken: null,
  memberId: null,
  nickname: null,
  isAutoLogin: false,
} as const;

/**
 * 로그인 상태. 자동 로그인을 켠 경우에만 기기에 저장합니다.
 * 로그아웃할 때는 clearAuth() 만 부르면 됩니다. 쿼리 캐시는 query-client.ts 가 함께 비웁니다.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    set => ({
      ...EMPTY_AUTH,
      setAuth: auth => set(auth),
      clearAuth: () => set(EMPTY_AUTH),
    }),
    {
      name: 'auth',
      storage: createJSONStorage(() => secureStorage),
      // 자동 로그인이 아니면 아무것도 저장하지 않습니다.
      partialize: state =>
        state.isAutoLogin
          ? {
              accessToken: state.accessToken,
              memberId: state.memberId,
              nickname: state.nickname,
              isAutoLogin: state.isAutoLogin,
            }
          : {},
    },
  ),
);
