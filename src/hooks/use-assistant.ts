import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
  skipToken,
  type MutationState,
  type QueryClient,
} from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { createAssistantMessage, getAssistantMessages } from '@/api/assistant';
import { useLatestWeatherNotification } from '@/hooks/use-notification';
import { useAuthStore } from '@/stores/auth-store';
import type {
  AssistantMessage,
  CoursePlan,
  CreateAssistantMessageRequest,
  CreateAssistantMessageResponse,
  RecommendedPlace,
} from '@/types/assistant';

function createMessage(
  content: string,
  isMine: boolean,
  coursePlan?: CoursePlan,
  recommendedPlaces?: RecommendedPlace[],
): AssistantMessage {
  const now = new Date();
  return {
    id: `local-${now.getTime()}-${isMine}`,
    isMine,
    content,
    sentAt: formatTime(now),
    createdAt: now.getTime(),
    coursePlan,
    recommendedPlaces,
  };
}

function formatTime(date: Date) {
  return date.toTimeString().slice(0, 5);
}

const getMessagesKey = (tripId: number) => ['assistant', 'messages', tripId];
/** 지난 대화를 못 불러온 동안 주고받은 대화 */
const getLocalKey = (tripId: number) => ['assistant', 'local', tripId];
const getAskKey = (tripId: number) => ['assistant', 'ask', tripId];
const getRefreshKey = (tripId: number) => ['assistant', 'refresh', tripId];

/** 받아 둔 대화를 다시 받은 결과. requestId 는 가장 최근에 보낸 요청입니다. */
type RefreshState = { requestId: symbol; hasError: boolean };

/**
 * 받아 둔 대화에 없는 날씨 추천만 생성 시각에 맞는 자리에 더합니다. (둘 다 최신순)
 * 통째로 바꾸면 답을 기다리는 질문과 코스 등록 상태가 사라집니다.
 */
function addWeatherMessages(
  current: AssistantMessage[],
  saved: AssistantMessage[],
) {
  const ids = new Set(current.map(message => message.id));
  const merged = [...current];
  saved
    .filter(
      message => message.id.startsWith('weather-') && !ids.has(message.id),
    )
    // 시각이 같아도 서버의 순서가 지켜지도록 오래된 것부터 넣습니다.
    .reverse()
    .forEach(message => {
      const createdAt = message.createdAt ?? 0;
      const index = merged.findIndex(
        other => (other.createdAt ?? 0) <= createdAt,
      );
      merged.splice(index === -1 ? merged.length : index, 0, message);
    });
  return merged;
}

/** 여행에서 나갔거나 접근이 거부되면, 이 여행의 대화 기록과 받은 답을 버립니다. */
export function clearAssistantCache(queryClient: QueryClient, tripId: number) {
  queryClient.removeQueries({ queryKey: getMessagesKey(tripId) });
  queryClient.removeQueries({ queryKey: getLocalKey(tripId) });
  queryClient.removeQueries({ queryKey: getRefreshKey(tripId) });
  const mutationCache = queryClient.getMutationCache();
  mutationCache
    .findAll({ mutationKey: getAskKey(tripId) })
    .forEach(mutation => mutationCache.remove(mutation));
}

/**
 * AI 비서와의 대화. 처음 열 때 지난 대화를 불러오고, 그 뒤는 앱 캐시에 이어 붙입니다.
 * 기록을 못 불러와도 질문은 할 수 있습니다. 그동안의 대화는 따로 두었다가, 기록을 불러오면 서버 값으로 바꿉니다.
 */
export function useAssistantChat(tripId: number) {
  const queryClient = useQueryClient();
  const messagesKey = getMessagesKey(tripId);
  const mutationKey = getAskKey(tripId);
  const localKey = getLocalKey(tripId);
  const refreshKey = getRefreshKey(tripId);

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

  /** 다시 받고 성공했는지 남깁니다. 대화 캐시를 고치면 history 의 오류가 지워져서 따로 둡니다. */
  const refreshMessages = async () => {
    const requestId = Symbol();
    // 그 사이 새 요청을 보냈거나 기록을 버렸으면 남기지 않습니다.
    const finish = (hasError: boolean) =>
      queryClient.setQueryData<RefreshState>(refreshKey, current =>
        current?.requestId === requestId ? { requestId, hasError } : current,
      );
    queryClient.setQueryData<RefreshState>(refreshKey, current => ({
      requestId,
      hasError: current?.hasError ?? false,
    }));
    try {
      const saved = await getAssistantMessages(tripId);
      finish(false);
      return saved;
    } catch (error) {
      finish(true);
      throw error;
    }
  };

  const history = useQuery({
    queryKey: messagesKey,
    // 최신 것부터 오래된 순입니다. (inverted 목록용)
    queryFn: async (context): Promise<AssistantMessage[]> => {
      const cached = queryClient.getQueryData<AssistantMessage[]>(messagesKey);
      // 받아 둔 대화가 있으면 signal 을 쓰지 않습니다. 화면을 나가 취소되면 그 사이 한 질문까지 되돌려집니다.
      const saved = cached
        ? await refreshMessages()
        : await getAssistantMessages(tripId, context.signal);
      const messages = saved
        .map(message => ({
          id: message.message_id,
          isMine: message.is_mine,
          content: message.content,
          sentAt: formatTime(new Date(message.created_at)),
          createdAt: new Date(message.created_at).getTime(),
          coursePlan: message.course_plan ?? undefined,
          recommendedPlaces: message.recommended_places ?? undefined,
        }))
        .reverse();
      const current = queryClient.getQueryData<AssistantMessage[]>(messagesKey);
      return cached && current
        ? addWeatherMessages(current, messages)
        : messages;
    },
    // 그 뒤의 대화는 캐시에 이어 붙입니다. 새 날씨 추천은 아래에서 직접 다시 받습니다.
    staleTime: Infinity,
    gcTime: Infinity,
    // 실패하면 바로 알리고 사용자가 다시 부릅니다.
    retry: false,
    // 답을 기다리거나 실패한 질문이 있을 때 저절로 다시 받으면 그 질문이 화면에서 사라집니다.
    enabled: latest?.status !== 'pending' && latest?.status !== 'error',
  });
  const local = useQuery<AssistantMessage[]>({
    queryKey: localKey,
    queryFn: skipToken,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const refresh = useQuery<RefreshState>({
    queryKey: refreshKey,
    queryFn: skipToken,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  // 날씨 추천은 서버가 먼저 보내므로, 화면이 보일 때마다 새로 온 것이 있는지 다시 받습니다.
  // 알림은 최근 것만 받아 오래된 추천을 놓칠 수 있어, 알림이 있는지와 관계없이 받습니다.
  const { refetch } = history;
  useFocusEffect(
    useCallback(() => {
      if (queryClient.getQueryData(getMessagesKey(tripId))) void refetch();
    }, [queryClient, tripId, refetch]),
  );

  // 화면을 보는 동안 날씨 알림이 왔는데 받아 둔 대화에 없으면 다시 받습니다.
  const { data: weatherNotification } = useLatestWeatherNotification(tripId);
  const weatherCourseId = weatherNotification?.target_id;
  const isWeatherMissing =
    weatherCourseId != null &&
    history.data !== undefined &&
    !history.data.some(message =>
      message.id.startsWith(`weather-${weatherCourseId}-`),
    );
  const isBusy = latest?.status === 'pending' || latest?.status === 'error';

  useEffect(() => {
    if (isWeatherMissing && !isBusy) {
      void queryClient.invalidateQueries({
        queryKey: getMessagesKey(tripId),
      });
    }
  }, [
    isWeatherMissing,
    isBusy,
    queryClient,
    tripId,
    weatherNotification?.notification_id,
  ]);

  /** 지금 대화를 쌓는 곳 */
  const getChatKey = () =>
    queryClient.getQueryData(messagesKey) ? messagesKey : localKey;

  const { mutate } = useMutation({
    mutationKey,
    gcTime: Infinity,
    mutationFn: (body: CreateAssistantMessageRequest) =>
      createAssistantMessage(tripId, body),
    onMutate: () => ({ memberId: useAuthStore.getState().memberId }),
    // 답을 기다리다 화면을 나가도 여기서 저장합니다.
    onSuccess: (answer, _body, context) => {
      // 그 사이 로그아웃했다면 이전 계정의 답은 버립니다.
      if (context.memberId !== useAuthStore.getState().memberId) return;
      // 그 사이 기록을 버렸다면(여행에서 나감) 답으로 되살리지 않습니다.
      const message = createMessage(
        answer.content,
        false,
        answer.course_plan ?? undefined,
        answer.recommended_places ?? undefined,
      );
      queryClient.setQueryData<AssistantMessage[]>(
        getChatKey(),
        current => current && [message, ...current],
      );
    },
  });

  const updateMessage = (
    messageId: string,
    changes: Partial<AssistantMessage>,
  ) =>
    [messagesKey, localKey].forEach(queryKey =>
      queryClient.setQueryData<AssistantMessage[]>(queryKey, current =>
        current?.map(message =>
          message.id === messageId ? { ...message, ...changes } : message,
        ),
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
    messages: history.data ?? local.data ?? [],
    // 처음 불러오는 동안만 입력을 막습니다. 한 번 실패한 뒤의 재시도는 막지 않습니다.
    isLoadingHistory: history.isPending && history.errorUpdateCount === 0,
    hasHistoryError: history.data === undefined && history.errorUpdateCount > 0,
    /** 받아 둔 대화는 있지만 새 날씨 추천을 다시 받지 못했으면 true */
    hasRefreshError:
      history.data !== undefined && refresh.data?.hasError === true,
    isReloadingHistory: history.isFetching,
    reloadHistory: history.refetch,
    isPending: latest?.status === 'pending',
    error: latest?.status === 'error' ? latest.error : null,
    ask: (content: string) => {
      // 늦게 도착한 기록이 지금 보내는 질문을 덮지 않게 조회를 그만둡니다.
      if (!queryClient.getQueryData(messagesKey)) {
        void queryClient.cancelQueries({ queryKey: messagesKey });
      }
      const message = createMessage(content, true);
      queryClient.setQueryData<AssistantMessage[]>(getChatKey(), current => [
        message,
        ...(current ?? []),
      ]);
      mutate({ content });
    },
    /** 실패한 질문을 다시 보냅니다. 질문은 이미 목록에 있습니다. */
    retry: () => {
      if (latest?.variables) mutate(latest.variables);
    },
  };
}
