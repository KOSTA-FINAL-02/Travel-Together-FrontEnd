import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createLogin, createMember } from '@/api/member';
import { useAuthStore } from '@/stores/auth-store';
import type { LoginMemberRequest } from '@/types/member';

type LoginVariables = LoginMemberRequest & {
  /** 켜면 앱을 다시 켜도 로그인이 유지됩니다. */
  isAutoLogin: boolean;
};

export function useCreateMember() {
  return useMutation({ mutationFn: createMember });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore(state => state.setAuth);

  return useMutation({
    mutationFn: ({ email, password }: LoginVariables) =>
      createLogin({ email, password }),
    // 이전 계정의 캐시와 진행 중인 조회를 버린 뒤 로그인 상태로 바꿉니다.
    onSuccess: async (data, { isAutoLogin }) => {
      await queryClient.cancelQueries();
      queryClient.removeQueries();
      setAuth({
        accessToken: data.access_token,
        memberId: data.member_id,
        nickname: data.nickname,
        isAutoLogin,
      });
    },
  });
}

/** 로그아웃. 쿼리 캐시는 토큰이 지워질 때 query-client.ts 가 비웁니다. */
export function useLogout() {
  return useAuthStore(state => state.clearAuth);
}
