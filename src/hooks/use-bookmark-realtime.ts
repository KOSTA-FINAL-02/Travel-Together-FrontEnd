import { useQueryClient } from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { subscribeSocket } from '@/api/socket';
import { useSocketStore } from '@/stores/socket-store';

/** 이 여행의 북마크 채널. 누가 북마크를 추가·삭제하면 서버가 알립니다. */
function getBookmarkTopic(tripId: number) {
  return `/topic/trips/${tripId}/bookmarks`;
}

/**
 * 화면이 보이는 동안 북마크 채널을 구독해 다른 멤버의 변경을 바로 반영합니다.
 * - 메시지는 "바뀌었다"는 신호로만 쓰고, 북마크 목록과 장소의 북마크 표시를 다시 받습니다.
 * - 다시 받기는 신호를 받은 뒤 시작한 조회로 하고, 몰려 와도 묶습니다(useQueuedBookmarkRefresh).
 * - 화면을 떠났거나 끊긴 동안의 메시지는 오지 않으므로, 보이면서 연결될 때마다 다시 받습니다.
 * - 여행에서 나간 경우의 안내는 코스 탭(useCourseRealtime)과 여행방이 합니다.
 */
export function useBookmarkRealtime(tripId: number) {
  const refresh = useQueuedBookmarkRefresh(tripId);
  const isConnected = useSocketStore(state => state.status === 'CONNECTED');
  const [isFocused, setIsFocused] = useState(false);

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

/**
 * 북마크 목록과 장소의 북마크 표시를 지금 시점 이후에 시작한 조회로 다시 받는 함수를 돌려줍니다.
 * TanStack 은 데이터가 없을 때(첫 조회) 진행 중 조회를 취소하지 않고 재사용해 옛 목록이 남을 수 있어,
 * 진행 중인 조회가 끝나기를 기다린 뒤 다시 받습니다. 기다리는 동안 온 요청은 하나로 묶습니다.
 */
function useQueuedBookmarkRefresh(tripId: number) {
  const queryClient = useQueryClient();
  // 예약 중인 조회. 한쪽 조회가 느려도 다른 쪽이 밀리지 않게 조회·여행별로 둡니다.
  const queuedRef = useRef<Set<string>>(new Set());

  return useCallback(() => {
    (['bookmark', 'trip'] as const).forEach(async name => {
      const id = `${name}|${tripId}`;
      if (queuedRef.current.has(id)) return;
      queuedRef.current.add(id);
      const queryKey = ['place', name, tripId];
      try {
        // cancelRefetch: false 는 진행 중인 조회를 그대로 기다립니다.
        await queryClient.refetchQueries(
          { queryKey, fetchStatus: 'fetching' },
          { cancelRefetch: false },
        );
      } finally {
        // 새 조회를 시작하기 바로 전에 풉니다. 이 뒤에 온 요청은 다시 예약됩니다.
        queuedRef.current.delete(id);
      }
      await queryClient.invalidateQueries({ queryKey });
    });
  }, [queryClient, tripId]);
}
