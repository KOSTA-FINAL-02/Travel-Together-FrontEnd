import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  type MutationState,
  type QueryClient,
} from '@tanstack/react-query';

import { createAssistantMessage, getAssistantMessages } from '@/api/assistant';
import { useAuthStore } from '@/stores/auth-store';
import type {
  AssistantMessage,
  CoursePlan,
  CreateAssistantMessageRequest,
  CreateAssistantMessageResponse,
} from '@/types/assistant';

function createMessage(
  content: string,
  isMine: boolean,
  coursePlan?: CoursePlan,
): AssistantMessage {
  const now = new Date();
  return {
    id: `local-${now.getTime()}-${isMine}`,
    isMine,
    content,
    sentAt: formatTime(now),
    coursePlan,
  };
}

function formatTime(date: Date) {
  return date.toTimeString().slice(0, 5);
}

const getMessagesKey = (tripId: number) => ['assistant', 'messages', tripId];
const getAskKey = (tripId: number) => ['assistant', 'ask', tripId];

/** 여행에서 나갔거나 접근이 거부되면, 이 여행의 대화 기록과 받은 답을 버립니다. */
export function clearAssistantCache(queryClient: QueryClient, tripId: number) {
  queryClient.removeQueries({ queryKey: getMessagesKey(tripId) });
  const mutationCache = queryClient.getMutationCache();
  mutationCache
    .findAll({ mutationKey: getAskKey(tripId) })
    .forEach(mutation => mutationCache.remove(mutation));
}

/** AI 비서와의 대화. 처음 열 때 지난 대화를 불러오고, 그 뒤는 앱 캐시에 이어 붙입니다. */
export function useAssistantChat(tripId: number) {
  const queryClient = useQueryClient();
  const messagesKey = getMessagesKey(tripId);
  const mutationKey = getAskKey(tripId);

  const history = useQuery({
    queryKey: messagesKey,
    // 최신 것부터 오래된 순입니다. (inverted 목록용)
    queryFn: async ({ signal }): Promise<AssistantMessage[]> => {
      const saved = await getAssistantMessages(tripId, signal);
      return saved
        .map(message => ({
          id: message.message_id,
          isMine: message.is_mine,
          content: message.content,
          sentAt: formatTime(new Date(message.created_at)),
          coursePlan: message.course_plan ?? undefined,
        }))
        .reverse();
    },
    // 다시 불러오면 답을 기다리는 질문이 사라질 수 있어 한 번만 가져옵니다.
    staleTime: Infinity,
    gcTime: Infinity,
  });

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
      // 그 사이 기록을 버렸다면(여행에서 나감) 답으로 되살리지 않습니다.
      const message = createMessage(
        answer.content,
        false,
        answer.course_plan ?? undefined,
      );
      queryClient.setQueryData<AssistantMessage[]>(
        messagesKey,
        current => current && [message, ...current],
      );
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

  const updateMessage = (
    messageId: string,
    changes: Partial<AssistantMessage>,
  ) =>
    queryClient.setQueryData<AssistantMessage[]>(messagesKey, current =>
      current?.map(message =>
        message.id === messageId ? { ...message, ...changes } : message,
      ),
    );

  const markPlanRegistered = (messageId: string) =>
    updateMessage(messageId, {
      isPlanRegistered: true,
      isPlanUnconfirmed: false,
    });

  const markPlanUnconfirmed = (messageId: string) =>
    updateMessage(messageId, { isPlanUnconfirmed: true });

  return {
    markPlanRegistered,
    markPlanUnconfirmed,
    messages: history.data ?? [],
    isLoadingHistory: history.isPending,
    historyError: history.data === undefined ? history.error : null,
    reloadHistory: history.refetch,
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
