import { request } from '@/api/client';
import type {
  CreateAssistantMessageRequest,
  CreateAssistantMessageResponse,
} from '@/types/assistant';

/** AI 비서에게 묻고 답을 받습니다. 대화는 서버가 여행·회원별로 기억합니다. */
export function createAssistantMessage(
  tripId: number,
  body: CreateAssistantMessageRequest,
) {
  return request<CreateAssistantMessageResponse>(
    `/trips/${tripId}/assistant-messages`,
    { method: 'POST', body },
  );
}
