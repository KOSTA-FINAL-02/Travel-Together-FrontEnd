import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { createVote, createVoteChoice, getVotes } from '@/api/vote';
import type { CreateVoteRequest, GetVotesResponse, Vote } from '@/types/vote';

function getVotesKey(tripId: number) {
  return ['vote', 'list', tripId];
}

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
 * 투표를 만듭니다. 성공하면 투표 목록을 다시 받습니다.
 * 실패 안내는 화면이 사라져도 뜨도록 여기서 띄웁니다. 로그인 만료는 자동 로그아웃되므로 안내하지 않습니다.
 */
export function useCreateVote(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateVoteRequest) => createVote(tripId, body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: getVotesKey(tripId) }),
    onError: error => {
      if (error instanceof ApiError && error.code === ErrorCode.UNAUTHORIZED) {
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
 * 투표합니다. 누르자마자 목록의 선택과 참여 수를 먼저 바꾸고, 실패하면 되돌립니다.
 * 끝나면 성공·실패와 상관없이 목록을 서버 값으로 다시 받습니다.
 * 실패 안내는 화면이 사라져도 뜨도록 여기서 띄웁니다. 로그인 만료는 자동 로그아웃되므로 안내하지 않습니다.
 */
export function useCreateVoteChoice(tripId: number) {
  const queryClient = useQueryClient();
  const queryKey = getVotesKey(tripId);

  return useMutation({
    mutationFn: ({ voteId, optionIds }: CreateVoteChoiceVariables) =>
      createVoteChoice(tripId, voteId, { vote_option_ids: optionIds }),
    onMutate: async ({ voteId, optionIds }) => {
      // 진행 중인 조회가 끝나며 먼저 바꾼 값을 덮어쓰지 않게 멈춥니다.
      await queryClient.cancelQueries({ queryKey });
      const previousVotes =
        queryClient.getQueryData<GetVotesResponse>(queryKey);
      queryClient.setQueryData<GetVotesResponse>(queryKey, votes =>
        votes?.map(vote =>
          vote.vote_id === voteId ? selectOptions(vote, optionIds) : vote,
        ),
      );
      return { previousVotes };
    },
    onError: (error, _variables, context) => {
      if (context?.previousVotes) {
        queryClient.setQueryData(queryKey, context.previousVotes);
      }
      if (error instanceof ApiError) {
        if (error.code === ErrorCode.UNAUTHORIZED) return;
        if (error.code === ErrorCode.VOTE_ENDED) {
          Alert.alert('마감된 투표예요', '투표 목록을 새로 불러올게요.');
          return;
        }
      }
      Alert.alert('투표하지 못했어요', '잠시 후 다시 시도해 주세요.');
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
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
