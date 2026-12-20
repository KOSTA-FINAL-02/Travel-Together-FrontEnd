import {
  hashKey,
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';

import {
  getMessages,
  getMessageTopic,
  MESSAGE_PAGE_SIZE,
  sendMessage,
} from '@/api/chat';
import { ErrorCode } from '@/api/error-code';
import { useSocketErrors, useSocketSubscription } from '@/hooks/use-socket';
import { useSocketStore } from '@/stores/socket-store';
import type { ChatMessage, GetMessagesResponse } from '@/types/chat';

type MessagesData = InfiniteData<GetMessagesResponse, number | null>;

function getMessagesKey(tripId: number) {
  return ['chat', 'messages', tripId];
}

/**
 * 여행방의 이전 메시지를 조회합니다. fetchNextPage 는 더 오래된 메시지를 불러옵니다.
 * data 는 받은 페이지를 모두 이어 붙인 목록이고, 최신 것부터 오래된 순입니다. (inverted 목록용)
 */
export function useMessages(tripId: number) {
  return useInfiniteQuery({
    queryKey: getMessagesKey(tripId),
    queryFn: ({ pageParam, signal }) => getMessages(tripId, pageParam, signal),
    initialPageParam: null as number | null,
    // 다음 페이지는 지금까지 받은 것보다 오래된 쪽입니다.
    // 받은 개수가 한 번에 받는 수보다 적으면 더 오래된 메시지가 없습니다.
    getNextPageParam: lastPage =>
      lastPage.length < MESSAGE_PAGE_SIZE ? null : lastPage[0]?.message_id,
    // 주소의 tripId 가 숫자가 아니면(NaN) 요청하지 않습니다.
    enabled: Number.isInteger(tripId),
    // pages 는 최신 페이지부터 쌓이고, 각 페이지 안은 서버가 오래된 순으로 줍니다.
    // 페이지 순서는 그대로 두고 페이지 안만 뒤집어 최신 것부터 잇습니다.
    select: data => data.pages.flatMap(page => [...page].reverse()),
  });
}

/**
 * 화면이 열려 있는 동안 새 메시지를 받아 useMessages 목록 맨 끝(최신)에 붙입니다.
 * 내가 보낸 메시지도 이 구독으로 돌아옵니다. 이미 있는 메시지는 다시 붙이지 않습니다.
 *
 * 목록을 조회하는 중에 온 메시지는 붙여도 조회 결과가 덮어쓰므로, 잠시 보관했다가 조회가 끝나면 합칩니다.
 * 구독이 걸리기 전에 저장된 메시지는 받지 못하므로, 연결될 때마다(처음 포함) 목록을 다시 받습니다.
 */
export function useMessageSubscription(tripId: number) {
  const queryClient = useQueryClient();
  const status = useSocketStore(state => state.status);
  // 조회 중이거나 아직 목록이 없을 때 받은 메시지
  const pendingMessagesRef = useRef<ChatMessage[]>([]);

  useSocketSubscription<ChatMessage>(getMessageTopic(tripId), message => {
    const queryKey = getMessagesKey(tripId);
    const state = queryClient.getQueryState<MessagesData>(queryKey);
    if (state?.fetchStatus === 'fetching' || state?.data === undefined) {
      pendingMessagesRef.current.push(message);
      return;
    }
    queryClient.setQueryData<MessagesData>(queryKey, data =>
      data ? addMessages(data, [message]) : data,
    );
  });

  // 조회가 성공하면 그동안 보관한 메시지를 합칩니다. 실패하면 다음 조회 성공까지 들고 있습니다.
  useEffect(() => {
    const queryHash = hashKey(getMessagesKey(tripId));
    return queryClient.getQueryCache().subscribe(event => {
      if (event.query.queryHash !== queryHash || event.type !== 'updated') {
        return;
      }
      if (event.action.type !== 'success') return;
      const messages = pendingMessagesRef.current;
      if (messages.length === 0) return;
      pendingMessagesRef.current = [];
      queryClient.setQueryData<MessagesData>(getMessagesKey(tripId), data =>
        data ? addMessages(data, messages) : data,
      );
    });
  }, [queryClient, tripId]);

  useEffect(() => {
    if (status !== 'CONNECTED') return;
    void queryClient.invalidateQueries({ queryKey: getMessagesKey(tripId) });
  }, [status, queryClient, tripId]);
}

/**
 * 목록에 없는 메시지만 가장 최근 페이지(pages[0])에 넣습니다.
 * 페이지 안은 서버와 같이 오래된 순(message_id 오름차순)으로 맞춥니다.
 */
function addMessages(data: MessagesData, messages: ChatMessage[]) {
  const ids = new Set(data.pages.flat().map(message => message.message_id));
  const newMessages: ChatMessage[] = [];
  for (const message of messages) {
    if (ids.has(message.message_id)) continue;
    ids.add(message.message_id);
    newMessages.push(message);
  }
  if (newMessages.length === 0) return data;
  const [latestPage = [], ...olderPages] = data.pages;
  const mergedPage = [...latestPage, ...newMessages].sort(
    (a, b) => a.message_id - b.message_id,
  );
  return { ...data, pages: [mergedPage, ...olderPages] };
}

/**
 * 메시지를 보내는 함수를 돌려줍니다. 보냈으면 true, 연결 전이라 못 보냈으면 안내하고 false 입니다.
 * 서버가 보내기를 거절하면(빈 메시지 등) 서버 메시지로 안내합니다.
 */
export function useSendMessage(tripId: number) {
  useSocketErrors((error, isConnectionError) => {
    // 연결 거절은 보내기와 상관이 없고, 강퇴·로그아웃은 다른 곳에서 처리합니다.
    if (isConnectionError) return;
    if (error.code === ErrorCode.REMOVED_FROM_TRIP) return;
    Alert.alert('메시지를 보내지 못했어요', error.message);
  });

  return (content: string) => {
    const isSent = sendMessage(tripId, content);
    if (!isSent) Alert.alert('연결 중이에요', '잠시 후 다시 보내 주세요.');
    return isSent;
  };
}
