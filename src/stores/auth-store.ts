import { create } from 'zustand';

type AuthState = {
  /** 메모리에만 있어 앱을 끄면 사라집니다. 저장 방식은 아직 정하지 않았습니다. */
  accessToken: string | null;
  setAccessToken: (accessToken: string) => void;
  clearAuth: () => void;
};

export const useAuthStore = create<AuthState>()(set => ({
  accessToken: null,
  setAccessToken: accessToken => set({ accessToken }),
  clearAuth: () => set({ accessToken: null }),
}));
