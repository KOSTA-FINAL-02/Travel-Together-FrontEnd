import { getMockMessages } from '@/api/chat.mock';
import { request } from '@/api/client';
import { publishSocket } from '@/api/socket';
import type { CreateMessageRequest, GetMessagesResponse } from '@/types/chat';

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

/** 여행방 메시지를 받는 주소. 보낸 메시지는 이전 메시지 조회와 같은 형식으로 옵니다. */
export function getMessageTopic(tripId: number) {
  return `/topic/trips/${tripId}/messages`;
}

/** 채팅 보내기 실패가 오는 나만의 에러 큐. 형식은 REST 실패 응답과 같습니다. */
export const CHAT_ERROR_QUEUE = '/user/queue/chat-errors';

/**
 * 여행방에 메시지를 보냅니다. 연결돼 있지 않으면 보내지 않고 false 를 돌려줍니다.
 * 보낸 메시지는 getMessageTopic() 구독으로 돌아오고, 실패는 CHAT_ERROR_QUEUE 로 옵니다.
 */
export function sendMessage(tripId: number, content: string) {
  const body: CreateMessageRequest = { content };
  return publishSocket(`/app/trips/${tripId}/messages`, body);
}
