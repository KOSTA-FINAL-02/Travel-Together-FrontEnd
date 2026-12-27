import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';

import { createBlock, deleteBlock, getBlocks } from '@/api/member';
import { useAuthStore } from '@/stores/auth-store';
import type { GetBlocksResponse } from '@/types/member';

const BLOCKS_KEY = ['member', 'blocks'];

/** 차단하거나 해제할 회원 */
type BlockVariables = { memberId: number; nickname: string };

/** 내가 차단한 회원 목록. 로그인한 사람만 조회합니다. */
export function useBlocks() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  return useQuery({
    queryKey: BLOCKS_KEY,
    queryFn: ({ signal }) => getBlocks(signal),
    enabled: isLoggedIn,
  });
}

/**
 * 후기와 채팅에서 차단한 회원의 글을 숨길 때 씁니다. 서버는 거르지 않고 보냅니다.
 * 목록을 받지 못하면 화면을 막지 않고 모두 보여 주되, hasError 로 숨기지 못했음을 알립니다.
 */
export function useBlockedMembers() {
  const { data, isLoading, isLoadingError, refetch } = useBlocks();
  const blockedIds = new Set(data?.map(block => block.member_id));
  return {
    /** 처음 받는 중. 숨길 글이 잠깐 보이지 않게 기다립니다. */
    isLoading,
    /** 받은 목록이 없어 아무도 숨기지 못합니다. 전에 받은 목록이 있으면 그 목록으로 숨기므로 false 입니다. */
    hasError: isLoadingError,
    refetch,
    isBlocked: (memberId: number | null) =>
      memberId !== null && blockedIds.has(memberId),
  };
}

/** 요청이 성공하면 목록을 바로 고치고(글이 곧바로 숨거나 보입니다) 서버 값으로 다시 받습니다. */
function useUpdateBlocks(
  mutationFn: (variables: BlockVariables) => Promise<null>,
  update: (
    blocks: GetBlocksResponse,
    variables: BlockVariables,
  ) => GetBlocksResponse,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onMutate: () => useAuthStore.getState().memberId,
    onSuccess: async (_data, variables, memberId) => {
      // 요청하는 동안 계정이 바뀌었으면 새 계정의 목록을 건드리지 않습니다.
      if (useAuthStore.getState().memberId !== memberId) return;
      // 먼저 시작한 조회가 고친 목록을 되돌리지 않게 취소합니다.
      await queryClient.cancelQueries({ queryKey: BLOCKS_KEY });
      // 받은 목록이 없으면 고치지 않습니다. 한 명만 든 목록을 전체 목록으로 잘못 보지 않게 합니다.
      queryClient.setQueryData<GetBlocksResponse>(
        BLOCKS_KEY,
        blocks => blocks && update(blocks, variables),
      );
      void queryClient.invalidateQueries({ queryKey: BLOCKS_KEY });
    },
  });
}

/** 확인을 받고 차단하는 함수를 돌려줍니다. */
export function useConfirmBlock() {
  const { mutate } = useUpdateBlocks(
    ({ memberId }) => createBlock({ member_id: memberId }),
    (blocks, { memberId, nickname }) => [
      { member_id: memberId, nickname, created_at: new Date().toISOString() },
      ...blocks.filter(block => block.member_id !== memberId),
    ],
  );

  return (member: BlockVariables) =>
    Alert.alert(
      `${member.nickname}님을 차단할까요?`,
      '이 사용자의 후기와 채팅이 보이지 않아요. 상대에게는 알리지 않아요.\n마이페이지에서 해제할 수 있어요.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '차단',
          style: 'destructive',
          onPress: () =>
            mutate(member, {
              onError: error => Alert.alert('차단하지 못했어요', error.message),
            }),
        },
      ],
    );
}

/** 확인을 받고 차단을 해제하는 함수를 돌려줍니다. */
export function useConfirmUnblock() {
  const { mutate } = useUpdateBlocks(
    ({ memberId }) => deleteBlock(memberId),
    (blocks, { memberId }) =>
      blocks.filter(block => block.member_id !== memberId),
  );

  return (member: BlockVariables) =>
    Alert.alert(
      `${member.nickname}님의 차단을 해제할까요?`,
      '이 사용자의 후기와 채팅이 다시 보여요.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '해제',
          onPress: () =>
            mutate(member, {
              onError: error =>
                Alert.alert('차단을 해제하지 못했어요', error.message),
            }),
        },
      ],
    );
}
