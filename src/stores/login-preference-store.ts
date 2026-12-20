import { create } from 'zustand';

import { secureStorage } from '@/stores/secure-storage';

const STORAGE_KEY = 'login-email';

type LoginPreferenceState = {
  /** "이메일 기억하기"를 켰을 때 저장된 이메일 */
  savedEmail: string | null;
  isHydrated: boolean;
  /** 저장된 이메일을 읽습니다. 실패해도 앱 시작을 막지 않고 빈 값으로 둡니다. */
  hydrate: () => Promise<void>;
  /** 이메일을 저장하고, null 이면 지웁니다. 저장에 실패해도 로그인에는 영향이 없습니다. */
  setSavedEmail: (savedEmail: string | null) => Promise<void>;
};

let hydration: Promise<void> | null = null;

/** 이메일 환경설정. 로그인과 무관하므로 읽기·쓰기 실패는 조용히 넘깁니다. */
export const useLoginPreferenceStore = create<LoginPreferenceState>()(set => ({
  savedEmail: null,
  isHydrated: false,

  hydrate: () => {
    hydration ??= (async () => {
      try {
        const savedEmail = await secureStorage.getItem(STORAGE_KEY);
        // 사용자가 이미 고른 값이 있으면 덮어쓰지 않습니다.
        set(state => (state.isHydrated ? state : { savedEmail }));
      } catch {
        // 읽지 못하면 이메일을 채우지 않습니다.
      } finally {
        set({ isHydrated: true });
      }
    })();
    return hydration;
  },

  setSavedEmail: async savedEmail => {
    set({ savedEmail, isHydrated: true });
    try {
      if (savedEmail === null) await secureStorage.removeItem(STORAGE_KEY);
      else await secureStorage.setItem(STORAGE_KEY, savedEmail);
    } catch {
      // 저장하지 못하면 다음 실행에서 이메일이 비어 있을 뿐입니다.
    }
  },
}));
