import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Alert } from 'react-native';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { createVote, createVoteChoice, getVotes } from '@/api/vote';
import { useAuthStore } from '@/stores/auth-store';
import type { CreateVoteRequest, GetVotesResponse, Vote } from '@/types/vote';

function getVotesKey(tripId: number) {
  return ['vote', 'list', tripId];
}

function getVoteChoiceMutationKey(tripId: number) {
  return ['vote', 'choice', tripId];
}

/**
 * 투표 쓰기(만들기·투표하기)의 네트워크 모드.
 * 기본값('online')은 오프라인이면 요청을 멈춰 두었다가 다시 연결될 때 보냅니다. 그 사이 취소하거나
 * 다른 계정으로 로그인해도 이전 요청이 그때의 토큰으로 나갑니다.
 * 'always' 는 바로 보내 연결 실패로 끝내므로 실패 안내·되돌리기가 그대로 동작합니다.
 * (지금 폰은 연결 감지를 설정하지 않아 항상 온라인으로 보고, 웹에서만 차이가 납니다)
 */
const VOTE_WRITE_NETWORK_MODE = 'always';

/** 여행의 투표 목록. 진행 중(마감 가까운 순) 다음에 마감된 투표(최근 순)가 옵니다. */
export function useVotes(tripId: number) {
  return useQuery({
    queryKey: getVotesKey(tripId),
    queryFn: ({ signal }) => getVotes(tripId, signal),
    // 주소의 tripId 가 숫자가 아니면(NaN) 요청하지 않습니다.
    enabled: Number.isInteger(tripId),
  });
}

/**
 * 화면이 보일 때마다(뒤로 돌아올 때 포함) 투표 목록을 다시 받습니다.
 * 화면이 보이면 투표 알림이 읽음 처리되므로, 새 투표가 목록에 없는 채로 알림만 사라지지 않게 합니다.
 */
export function useRefreshVotesOnFocus(tripId: number) {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      if (!Number.isInteger(tripId)) return;
      // 투표하는 중이면 먼저 바꿔 둔 선택을 옛 서버 값으로 덮지 않게 건너뜁니다. 끝나면 목록을 다시 받습니다.
      const mutationKey = getVoteChoiceMutationKey(tripId);
      if (queryClient.isMutating({ mutationKey }) > 0) return;
      // 처음 열어 이미 받는 중이면 그 요청을 그대로 씁니다.
      void queryClient.invalidateQueries(
        { queryKey: getVotesKey(tripId) },
        { cancelRefetch: false },
      );
    }, [queryClient, tripId]),
  );
}

/**
 * 투표를 만듭니다. 성공하면 투표 목록을 다시 받습니다.
 * 실패 안내는 화면이 사라져도 뜨도록 여기서 띄웁니다. 로그인 만료는 자동 로그아웃되므로 안내하지 않습니다.
 */
export function useCreateVote(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateVoteRequest) => createVote(tripId, body),
    networkMode: VOTE_WRITE_NETWORK_MODE,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: getVotesKey(tripId) }),
    onError: error => {
      if (error instanceof ApiError && error.code === ErrorCode.UNAUTHORIZED) {
        return;
      }
      if (
        error instanceof ApiError &&
        error.code === ErrorCode.INVALID_VOTE_END_AT
      ) {
        Alert.alert(
          '마감 시각이 이미 지났어요',
          '마감 시각을 다시 골라 주세요.',
        );
        return;
      }
      Alert.alert('투표를 올리지 못했어요', '잠시 후 다시 시도해 주세요.');
    },
  });
}

/** 투표할 투표와 고른 항목들. 다시 보내면 이전 선택을 이 목록으로 바꿉니다. */
type CreateVoteChoiceVariables = {
  voteId: number;
  optionIds: number[];
};

/**
 * 투표합니다. 누르자마자 그 투표의 선택과 참여 수를 먼저 바꾸고, 실패하면 그 투표만 되돌립니다.
 * 같은 투표의 요청은 끝날 때까지 화면이 막습니다(usePendingVoteIds). 그래서 한 투표에 요청이 겹치지 않습니다.
 * 끝나면 성공·실패와 상관없이 목록을 서버 값으로 다시 받습니다.
 * 요청 중에 로그아웃했거나 계정이 바뀌었으면 되돌리기와 다시 받기를 하지 않습니다.
 * (이전 계정의 목록이 지워진 캐시에 다시 들어가지 않게 합니다)
 * 실패 안내는 화면이 사라져도 뜨도록 여기서 띄웁니다. 로그인 만료는 자동 로그아웃되므로 안내하지 않습니다.
 */
export function useCreateVoteChoice(tripId: number) {
  const queryClient = useQueryClient();
  const queryKey = getVotesKey(tripId);

  return useMutation({
    mutationKey: getVoteChoiceMutationKey(tripId),
    mutationFn: ({ voteId, optionIds }: CreateVoteChoiceVariables) =>
      createVoteChoice(tripId, voteId, { vote_option_ids: optionIds }),
    networkMode: VOTE_WRITE_NETWORK_MODE,
    onMutate: async ({ voteId, optionIds }) => {
      const { memberId } = useAuthStore.getState();
      // 진행 중인 조회가 끝나며 먼저 바꾼 값을 덮어쓰지 않게 멈춥니다.
      await queryClient.cancelQueries({ queryKey });
      const previousVote = queryClient
        .getQueryData<GetVotesResponse>(queryKey)
        ?.find(vote => vote.vote_id === voteId);
      queryClient.setQueryData<GetVotesResponse>(queryKey, votes =>
        votes?.map(vote =>
          vote.vote_id === voteId ? selectOptions(vote, optionIds) : vote,
        ),
      );
      return { memberId, previousVote };
    },
    onError: (error, { voteId }, context) => {
      if (error instanceof ApiError && error.code === ErrorCode.UNAUTHORIZED) {
        return;
      }
      if (context !== undefined) {
        if (useAuthStore.getState().memberId !== context.memberId) return;
        const { previousVote } = context;
        if (previousVote !== undefined) {
          queryClient.setQueryData<GetVotesResponse>(queryKey, votes =>
            votes?.map(vote => (vote.vote_id === voteId ? previousVote : vote)),
          );
        }
      }
      if (error instanceof ApiError && error.code === ErrorCode.VOTE_ENDED) {
        Alert.alert('마감된 투표예요', '투표 목록을 새로 불러올게요.');
        return;
      }
      Alert.alert('투표하지 못했어요', '잠시 후 다시 시도해 주세요.');
    },
    onSettled: (_data, _error, _variables, context) => {
      if (
        context !== undefined &&
        useAuthStore.getState().memberId !== context.memberId
      ) {
        return;
      }
      return queryClient.invalidateQueries({ queryKey });
    },
  });
}

/** 투표하기 요청이 끝나지 않은 투표의 vote_id 들. 화면은 이 투표의 버튼을 막습니다. */
export function usePendingVoteIds(tripId: number) {
  return useMutationState({
    filters: {
      mutationKey: getVoteChoiceMutationKey(tripId),
      status: 'pending',
    },
    select: mutation =>
      (mutation.state.variables as CreateVoteChoiceVariables).voteId,
  });
}

/** 서버가 할 일을 먼저 반영합니다. 고른 항목으로 바꾸고 득표 수와 참여 수를 맞춥니다. */
function selectOptions(vote: Vote, optionIds: number[]): Vote {
  const options = vote.options.map(option => {
    const isSelected = optionIds.includes(option.vote_option_id);
    return {
      ...option,
      is_selected: isSelected,
      choice_count:
        option.choice_count + Number(isSelected) - Number(option.is_selected),
    };
  });
  return {
    ...vote,
    options,
    is_voted: true,
    participant_count: vote.participant_count + (vote.is_voted ? 0 : 1),
  };
}
