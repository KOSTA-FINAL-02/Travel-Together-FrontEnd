import { useQueryClient } from '@tanstack/react-query';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { subscribeSocket } from '@/api/socket';
import { applyReceivedCourse, refreshCourses } from '@/hooks/use-course';
import { useSocketErrors } from '@/hooks/use-socket';
import { useSocketStore } from '@/stores/socket-store';

/** 이 여행의 코스 채널. 다른 멤버가 일차를 바꾸면 서버가 바뀐 일차를 하나씩 보냅니다. */
function getCourseTopic(tripId: number) {
  return `/topic/trips/${tripId}/courses`;
}

/**
 * 코스 탭이 보이는 동안 코스 채널을 구독해 다른 멤버의 변경을 바로 반영합니다. 코스 탭 화면에서 부릅니다.
 * - 웹소켓은 받기 전용입니다. 담기·삭제·옮기기는 지금처럼 REST 로 보냅니다.
 * - 탭을 떠나면 구독만 풉니다. 연결은 여행방이 유지합니다(같은 연결을 채팅도 씁니다).
 * - 끊긴 동안·탭을 떠나 있던 동안의 메시지는 오지 않으므로, 보이면서 연결돼 있게 될 때마다
 *   (탭에 돌아옴, 다시 연결됨) 코스를 다시 받아 따라잡습니다.
 * - 서버가 코스 채널 구독을 거절하면(이 여행의 구성원이 아님) 알리고 홈으로 돌아갑니다.
 * 목 데이터 모드에서는 연결하지 않으므로 아무것도 받지 않습니다.
 */
export function useCourseRealtime(tripId: number) {
  const queryClient = useQueryClient();
  const isConnected = useSocketStore(state => state.status === 'CONNECTED');
  const [isFocused, setIsFocused] = useState(false);
  const isRejectedRef = useRef(false);
  const topic = getCourseTopic(tripId);

  useFocusEffect(
    useCallback(() => {
      if (!Number.isInteger(tripId)) return;
      setIsFocused(true);
      const unsubscribe = subscribeSocket<unknown>(topic, body =>
        applyReceivedCourse(queryClient, tripId, body),
      );
      return () => {
        unsubscribe();
        setIsFocused(false);
      };
    }, [queryClient, tripId, topic]),
  );

  // 보이면서 연결돼 있게 된 순간(탭에 돌아옴·다시 연결됨) 놓친 변경을 따라잡습니다.
  // 이미 받는 중(첫 조회 등)이면 그 조회를 씁니다.
  useEffect(() => {
    if (isFocused && isConnected) void refreshCourses(queryClient, tripId);
  }, [isFocused, isConnected, queryClient, tripId]);

  useSocketErrors(error => {
    if (getRejectedDestination(error.data) !== topic) return;
    if (isRejectedRef.current) return;
    isRejectedRef.current = true;
    Alert.alert(
      '이 여행의 일정을 볼 수 없어요',
      '여행에 참여하고 있지 않아요. 홈으로 돌아갑니다.',
      [{ text: '확인', onPress: () => router.dismissTo('/') }],
      { cancelable: false },
    );
  });
}

/** 구독 거절 알림의 data.destination. 다른 알림(강퇴 등)이면 undefined 입니다. */
function getRejectedDestination(data: unknown) {
  if (typeof data !== 'object' || data === null) return undefined;
  const { destination } = data as { destination?: unknown };
  return typeof destination === 'string' ? destination : undefined;
}
