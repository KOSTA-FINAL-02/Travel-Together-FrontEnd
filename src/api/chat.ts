import { getMockMessages } from '@/api/chat.mock';
import { request } from '@/api/client';
import type { GetMessagesResponse } from '@/types/chat';

/** true 면 서버 대신 api/chat.mock.ts 의 임시 응답을 씁니다. */
const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';

/** 한 번에 불러오는 메시지 수. 받은 개수가 이보다 적으면 더 오래된 메시지가 없습니다. */
export const MESSAGE_PAGE_SIZE = 30;

/**
 * 여행방의 이전 메시지를 조회합니다. 오래된 것부터 최신 순입니다.
 * beforeId 를 주면 그 메시지보다 오래된 것만 받습니다. (받은 목록 첫 메시지의 id 를 넘깁니다)
 */
export function getMessages(
  tripId: number,
  beforeId: number | null,
  signal?: AbortSignal,
) {
  if (USE_MOCK_API) return getMockMessages(beforeId, MESSAGE_PAGE_SIZE);
  // before_id 는 처음 불러올 때 보내지 않습니다. (가장 최근 메시지부터)
  const query =
    beforeId === null
      ? `size=${MESSAGE_PAGE_SIZE}`
      : `size=${MESSAGE_PAGE_SIZE}&before_id=${beforeId}`;
  return request<GetMessagesResponse>(`/trips/${tripId}/messages?${query}`, {
    signal,
  });
}
