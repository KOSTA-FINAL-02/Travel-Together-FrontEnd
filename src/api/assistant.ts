import { ApiError, request } from '@/api/client';
import type {
  CreateAssistantMessageRequest,
  CreateAssistantMessageResponse,
  GetAssistantMessagesResponse,
} from '@/types/assistant';

/** 기록 조회를 기다리는 동안은 질문할 수 없어 대기 상한을 둡니다. */
const HISTORY_TIMEOUT_MS = 10_000;

/**
 * AI 비서와의 지난 대화를 조회합니다.
 * HISTORY_TIMEOUT_MS 안에 응답이 없으면 요청을 취소하고 ApiError(0)으로 실패합니다.
 */
export async function getAssistantMessages(
  tripId: number,
  signal?: AbortSignal,
) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  let isTimedOut = false;
  const timer = setTimeout(() => {
    isTimedOut = true;
    abort();
  }, HISTORY_TIMEOUT_MS);
  try {
    return await request<GetAssistantMessagesResponse>(
      `/trips/${tripId}/assistant-messages`,
      { signal: controller.signal },
    );
  } catch (error) {
    if (!isTimedOut) throw error;
    throw new ApiError(0, '응답이 늦어 지난 대화를 불러오지 못했어요.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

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
