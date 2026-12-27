import { request } from '@/api/client';
import type {
  CreateVoteChoiceRequest,
  CreateVoteRequest,
  CreateVoteResponse,
  GetVotesResponse,
} from '@/types/vote';

/** 여행의 투표 목록을 조회합니다. 진행 중(마감 가까운 순) 다음에 마감된 투표(최근 순)가 옵니다. */
export function getVotes(tripId: number, signal?: AbortSignal) {
  return request<GetVotesResponse>(`/trips/${tripId}/votes`, { signal });
}

/** 투표를 만듭니다. 돌려받는 값은 만든 투표의 vote_id 입니다. */
export function createVote(tripId: number, body: CreateVoteRequest) {
  return request<CreateVoteResponse>(`/trips/${tripId}/votes`, {
    method: 'POST',
    body,
  });
}

/**
 * 투표합니다. 다시 보내면 이전 선택을 이 목록으로 바꿉니다.
 * 마감된 투표는 ErrorCode.VOTE_ENDED 로 실패합니다.
 */
export function createVoteChoice(
  tripId: number,
  voteId: number,
  body: CreateVoteChoiceRequest,
) {
  return request<null>(`/trips/${tripId}/votes/${voteId}/choices`, {
    method: 'POST',
    body,
  });
}
