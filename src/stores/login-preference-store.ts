import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { secureStorage } from '@/stores/secure-storage';

type LoginPreferenceState = {
  /** "이메일 기억하기"를 켰을 때 저장된 이메일 */
  savedEmail: string | null;
  setSavedEmail: (savedEmail: string | null) => void;
};

export const useLoginPreferenceStore = create<LoginPreferenceState>()(
  persist(
    set => ({
      savedEmail: null,
      setSavedEmail: savedEmail => set({ savedEmail }),
    }),
    {
      name: 'login-preference',
      storage: createJSONStorage(() => secureStorage),
    },
  ),
);
