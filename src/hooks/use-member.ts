import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createLogin,
  createMember,
  getMember,
  updateMember,
  updateMemberPassword,
} from '@/api/member';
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
    mutationFn: async ({ email, password, isAutoLogin }: LoginVariables) => {
      const data = await createLogin({ email, password });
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
    },
  });
}

/** 로그아웃. 쿼리 캐시는 토큰이 지워질 때 query-client.ts 가 비웁니다. */
export function useLogout() {
  return useAuthStore(state => state.clearAuth);
}

export function useMember() {
  return useQuery({
    queryKey: ['member', 'me'],
    queryFn: ({ signal }) => getMember(signal),
    // 편집 화면이 이 값으로 입력칸을 채우므로, 지난번 값을 남기지 않고 매번 새로 받습니다.
    gcTime: 0,
  });
}

export function useUpdateMember() {
  const queryClient = useQueryClient();
  const updateNickname = useAuthStore(state => state.updateNickname);

  return useMutation({
    mutationFn: updateMember,
    onSuccess: (memberId, { nickname }) => {
      // 서버가 돌려준 id 는 저장을 요청한 계정입니다.
      void updateNickname(memberId, nickname);
      // 닉네임은 여행 구성원·채팅·지출 등 여러 조회에 실려 있어 모두 다시 받습니다.
      void queryClient.invalidateQueries();
    },
  });
}

export function useUpdateMemberPassword() {
  return useMutation({ mutationFn: updateMemberPassword });
}
