import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { subscribeSocket } from '@/api/socket';
import { useSocketStore } from '@/stores/socket-store';

/** 이 여행의 북마크 채널. 누가 북마크를 추가·삭제하면 서버가 알립니다. */
function getBookmarkTopic(tripId: number) {
  return `/topic/trips/${tripId}/bookmarks`;
}

/**
 * 화면이 보이는 동안 북마크 채널을 구독해 다른 멤버의 변경을 바로 반영합니다.
 * - 메시지는 "바뀌었다"는 신호로만 쓰고, 북마크 목록과 장소의 북마크 표시를 다시 받습니다.
 * - 화면을 떠났거나 끊긴 동안의 메시지는 오지 않으므로, 보이면서 연결될 때마다 다시 받습니다.
 * - 여행에서 나간 경우의 안내는 코스 탭(useCourseRealtime)과 여행방이 합니다.
 */
export function useBookmarkRealtime(tripId: number) {
  const queryClient = useQueryClient();
  const isConnected = useSocketStore(state => state.status === 'CONNECTED');
  const [isFocused, setIsFocused] = useState(false);

  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: ['place', 'bookmark', tripId],
    });
    void queryClient.invalidateQueries({
      queryKey: ['place', 'trip', tripId],
    });
  }, [queryClient, tripId]);

  useFocusEffect(
    useCallback(() => {
      if (!Number.isInteger(tripId)) return;
      setIsFocused(true);
      const unsubscribe = subscribeSocket<unknown>(
        getBookmarkTopic(tripId),
        refresh,
      );
      return () => {
        unsubscribe();
        setIsFocused(false);
      };
    }, [refresh, tripId]),
  );

  useEffect(() => {
    if (isFocused && isConnected) refresh();
  }, [isFocused, isConnected, refresh]);
}
