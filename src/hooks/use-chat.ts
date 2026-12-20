import { useInfiniteQuery } from '@tanstack/react-query';

import { getMessages, MESSAGE_PAGE_SIZE } from '@/api/chat';

/**
 * 여행방의 이전 메시지를 조회합니다. fetchNextPage 는 더 오래된 메시지를 불러옵니다.
 * data 는 받은 페이지를 모두 이어 붙인 목록이고, 오래된 것부터 최신 순입니다.
 */
export function useMessages(tripId: number) {
  return useInfiniteQuery({
    queryKey: ['chat', 'messages', tripId],
    queryFn: ({ pageParam, signal }) => getMessages(tripId, pageParam, signal),
    initialPageParam: null as number | null,
    // 다음 페이지는 지금까지 받은 것보다 오래된 쪽입니다.
    // 받은 개수가 한 번에 받는 수보다 적으면 더 오래된 메시지가 없습니다.
    getNextPageParam: lastPage =>
      lastPage.length < MESSAGE_PAGE_SIZE ? null : lastPage[0]?.message_id,
    // 주소의 tripId 가 숫자가 아니면(NaN) 요청하지 않습니다.
    enabled: Number.isInteger(tripId),
    // pages 는 최신 페이지부터 쌓이므로 뒤집어서 오래된 것부터 잇습니다.
    select: data => [...data.pages].reverse().flat(),
  });
}
