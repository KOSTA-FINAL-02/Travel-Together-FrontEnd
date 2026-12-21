import { request } from '@/api/client';
import {
  createMockVote,
  createMockVoteChoice,
  getMockVotes,
} from '@/api/vote.mock';
import type {
  CreateVoteChoiceRequest,
  CreateVoteRequest,
  CreateVoteResponse,
  GetVotesResponse,
} from '@/types/vote';

/** true 면 서버 대신 api/vote.mock.ts 의 임시 응답을 씁니다. */
const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';

/** 여행의 투표 목록을 조회합니다. 진행 중(마감 가까운 순) 다음에 마감된 투표(최근 순)가 옵니다. */
export function getVotes(tripId: number, signal?: AbortSignal) {
  if (USE_MOCK_API) return getMockVotes();
  return request<GetVotesResponse>(`/trips/${tripId}/votes`, { signal });
}

/** 투표를 만듭니다. 돌려받는 값은 만든 투표의 vote_id 입니다. */
export function createVote(tripId: number, body: CreateVoteRequest) {
  if (USE_MOCK_API) return createMockVote(body);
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
  if (USE_MOCK_API) return createMockVoteChoice(voteId, body.vote_option_ids);
  return request<null>(`/trips/${tripId}/votes/${voteId}/choices`, {
    method: 'POST',
    body,
  });
}
