import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createLogin, createMember } from '@/api/member';

export function useCreateMember() {
  return useMutation({ mutationFn: createMember });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createLogin,
    // 이전 계정의 캐시와 진행 중인 조회를 버립니다.
    onSuccess: async () => {
      await queryClient.cancelQueries();
      queryClient.removeQueries();
    },
  });
}
