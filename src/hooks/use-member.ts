import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getKakaoAccessToken } from '@/api/kakao-sdk';
import { createKakaoLogin, createLogin, createMember } from '@/api/member';
import { useAuthStore } from '@/stores/auth-store';
import type { LoginMemberRequest, LoginMemberResponse } from '@/types/member';

type LoginVariables = LoginMemberRequest & {
  /** 켜면 앱을 다시 켜도 로그인이 유지됩니다. */
  isAutoLogin: boolean;
};

export function useCreateMember() {
  return useMutation({ mutationFn: createMember });
}

/** 서버의 로그인 응답으로 앱을 로그인 상태로 바꾸는 함수를 돌려줍니다. */
function useStartSession() {
  const queryClient = useQueryClient();
  const setAuth = useAuthStore(state => state.setAuth);

  return async (data: LoginMemberResponse, isAutoLogin: boolean) => {
    // 이전 계정의 캐시와 진행 중인 조회를 버린 뒤 로그인 상태로 바꿉니다.
    await queryClient.cancelQueries();
    queryClient.removeQueries();
    // isSaved: 요청한 자동 로그인 설정을 기기에 저장했는지
    return setAuth({
      accessToken: data.access_token,
      memberId: data.member_id,
      nickname: data.nickname,
      isAutoLogin,
    });
  };
}

export function useLogin() {
  const startSession = useStartSession();

  return useMutation({
    mutationFn: async ({ email, password, isAutoLogin }: LoginVariables) =>
      startSession(await createLogin({ email, password }), isAutoLogin),
  });
}

/** 카카오 로그인. 항상 자동 로그인으로 저장합니다. 사용자가 취소하면 결과가 null 입니다. */
export function useKakaoLogin() {
  const startSession = useStartSession();

  return useMutation({
    mutationFn: async () => {
      const kakaoToken = await getKakaoAccessToken();
      if (kakaoToken === null) return null;
      return startSession(
        await createKakaoLogin({ access_token: kakaoToken }),
        true,
      );
    },
  });
}

/** 로그아웃. 쿼리 캐시는 토큰이 지워질 때 query-client.ts 가 비웁니다. */
export function useLogout() {
  return useAuthStore(state => state.clearAuth);
}
