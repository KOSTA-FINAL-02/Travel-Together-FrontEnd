import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getAppleCredential } from '@/api/apple-sdk';
import { getKakaoAccessToken } from '@/api/kakao-sdk';
import {
  createAppleLogin,
  createKakaoLogin,
  createLogin,
  createLogout,
  createMember,
  deleteMember,
  deleteMemberAccount,
  getMember,
  updateMember,
  updateMemberPassword,
} from '@/api/member';
import { registerPushToken } from '@/api/notification';
import { useAuthStore } from '@/stores/auth-store';
import type {
  GetMemberResponse,
  LoginMemberRequest,
  LoginMemberResponse,
  UpdateMemberPasswordRequest,
} from '@/types/member';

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
      refreshToken: data.refresh_token,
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

/** Apple 로그인. 항상 자동 로그인으로 저장합니다. 사용자가 취소하면 결과가 null 입니다. */
export function useAppleLogin() {
  const startSession = useStartSession();

  return useMutation({
    mutationFn: async () => {
      const credential = await getAppleCredential();
      if (credential === null) return null;
      return startSession(
        await createAppleLogin({
          authorization_code: credential.authorizationCode,
          name: credential.name ?? undefined,
        }),
        true,
      );
    },
  });
}

/**
 * 로그아웃. 쿼리 캐시는 토큰이 지워질 때 query-client.ts 가 비웁니다.
 * 서버의 리프레시 토큰은 기다리지 않고 지웁니다. 실패해도 이 기기에는 토큰이 남지 않습니다.
 */
export function useLogout() {
  return () => {
    const { refreshToken, clearAuth } = useAuthStore.getState();
    const result = clearAuth();
    if (refreshToken !== null) {
      void createLogout({ refresh_token: refreshToken }).catch(() => undefined);
    }
    return result;
  };
}

/** 회원 탈퇴. 성공하면 이 기기도 로그아웃합니다. */
export function useDeleteMember() {
  return useMutation({
    mutationFn: async () => {
      const { memberId } = useAuthStore.getState();
      await deleteMember();
      const state = useAuthStore.getState();
      // 요청하는 동안 다른 계정으로 바뀌었다면 그 로그인은 두어야 합니다.
      if (state.memberId === memberId) await state.clearAuth();
    },
  });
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

export function useDeleteMemberAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteMemberAccount,
    onMutate: () => useAuthStore.getState().memberId,
    onSuccess: async (_data, _variables, memberId) => {
      // 다시 받기에 실패해도 지운 계좌가 남지 않게, 내 정보의 계좌를 바로 비웁니다.
      if (useAuthStore.getState().memberId === memberId) {
        // 먼저 시작한 조회를 취소해야, 비운 값이 되돌려지지 않습니다.
        await queryClient.cancelQueries({ queryKey: ['member', 'me'] });
        queryClient.setQueryData<GetMemberResponse>(
          ['member', 'me'],
          member =>
            member && {
              ...member,
              member_name: null,
              bank_code: null,
              account_num: null,
            },
        );
      }
      // 내 정보와 정산 내역에 계좌가 실려 있어 다시 받습니다.
      await queryClient.invalidateQueries();
    },
  });
}

/** 비밀번호 변경. 다른 기기는 다시 로그인해야 하고, 이 기기는 새 토큰으로 로그인을 유지합니다. */
export function useUpdateMemberPassword() {
  return useMutation({
    mutationFn: async (body: UpdateMemberPasswordRequest) => {
      const { memberId, updateTokens } = useAuthStore.getState();
      const tokens = await updateMemberPassword(body);
      if (memberId === null) return;
      const isUpdated = updateTokens(memberId, {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
      });
      // 서버가 이 회원의 푸시 토큰을 모두 지우므로, 이 기기만 다시 등록합니다.
      if (isUpdated) void registerPushToken();
    },
  });
}
