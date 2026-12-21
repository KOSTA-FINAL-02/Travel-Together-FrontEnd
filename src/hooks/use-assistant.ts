import {
  skipToken,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type MutationState,
} from '@tanstack/react-query';

import { createAssistantMessage } from '@/api/assistant';
import { useAuthStore } from '@/stores/auth-store';
import type {
  AssistantMessage,
  CreateAssistantMessageRequest,
  CreateAssistantMessageResponse,
} from '@/types/assistant';

function createMessage(content: string, isMine: boolean): AssistantMessage {
  const now = new Date();
  return {
    id: now.getTime(),
    isMine,
    content,
    sentAt: now.toTimeString().slice(0, 5),
  };
}

/**
 * AI 비서와의 대화. 지난 대화를 조회하는 API 가 없어 앱 안의 캐시에 보관합니다.
 * 화면을 나갔다 들어와도 남고, 앱을 끄거나 로그아웃하면 사라집니다.
 */
export function useAssistantChat(tripId: number) {
  const queryClient = useQueryClient();
  const messagesKey = ['assistant', 'messages', tripId];
  const mutationKey = ['assistant', 'ask', tripId];

  // 서버에서 가져오지 않고, 아래에서 직접 채우는 캐시입니다.
  const { data } = useQuery<AssistantMessage[]>({
    queryKey: messagesKey,
    queryFn: skipToken,
    initialData: [],
    gcTime: Infinity,
  });

  // 최신 것부터 오래된 순입니다. (inverted 목록용)
  const addMessage = (message: AssistantMessage) =>
    queryClient.setQueryData<AssistantMessage[]>(messagesKey, current => [
      message,
      ...(current ?? []),
    ]);

  const { mutate } = useMutation({
    mutationKey,
    gcTime: Infinity,
    mutationFn: (body: CreateAssistantMessageRequest) =>
      createAssistantMessage(tripId, body),
    onMutate: () => ({ accessToken: useAuthStore.getState().accessToken }),
    // 답을 기다리다 화면을 나가도 여기서 저장합니다.
    onSuccess: (answer, _body, context) => {
      // 그 사이 로그아웃했다면 이전 계정의 답은 버립니다.
      if (context.accessToken !== useAuthStore.getState().accessToken) return;
      addMessage(createMessage(answer.content, false));
    },
  });

  // 화면을 다시 열어도 답을 기다리는 중인지, 실패했는지 알 수 있게 합니다.
  const states = useMutationState({
    filters: { mutationKey },
    select: mutation =>
      mutation.state as MutationState<
        CreateAssistantMessageResponse,
        Error,
        CreateAssistantMessageRequest
      >,
  });
  const latest = states.at(-1);

  return {
    messages: data ?? [],
    isPending: latest?.status === 'pending',
    error: latest?.status === 'error' ? latest.error : null,
    ask: (content: string) => {
      addMessage(createMessage(content, true));
      mutate({ content });
    },
    /** 실패한 질문을 다시 보냅니다. 질문은 이미 목록에 있습니다. */
    retry: () => {
      if (latest?.variables) mutate(latest.variables);
    },
  };
}
