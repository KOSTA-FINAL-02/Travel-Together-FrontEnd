import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { subscribeSocket } from '@/api/socket';
import { useQueuedCoursesRefresh } from '@/hooks/use-course';
import { useSocketErrors } from '@/hooks/use-socket';
import { useSocketStore } from '@/stores/socket-store';

/** 이 여행의 코스 채널. 다른 멤버가 일차를 바꾸면 서버가 바뀐 일차를 하나씩 보냅니다. */
function getCourseTopic(tripId: number) {
  return `/topic/trips/${tripId}/courses`;
}

/**
 * 코스 탭이 보이는 동안 코스 채널을 구독해 다른 멤버의 변경을 바로 반영합니다. 코스 탭 화면에서 부릅니다.
 * - 웹소켓은 받기 전용입니다. 담기·삭제·옮기기는 지금처럼 REST 로 보냅니다.
 * - 받은 메시지는 "코스가 바뀌었다"는 신호로만 쓰고, 내용으로 캐시를 고치지 않고 코스를 다시 받습니다.
 *   진실의 출처를 서버 목록(GET) 하나로 두면, 일차마다 따로 매기는 version 으로는 알 수 없는 메시지 유실
 *   (다른 일차의 메시지를 놓침)이나 첫 조회와 메시지가 엇갈리는 경우를 따로 맞출 필요가 없습니다.
 *   다시 받기는 메시지를 받은 뒤 시작한 조회로 하고, 몰려 와도 묶습니다(useQueuedCoursesRefresh).
 * - 탭을 떠나면 구독만 풉니다. 연결은 여행방이 유지합니다(같은 연결을 채팅도 씁니다).
 * - 끊긴 동안·탭을 떠나 있던 동안의 메시지는 오지 않으므로, 보이면서 연결돼 있게 될 때마다
 *   (탭에 돌아옴, 다시 연결됨) 코스를 다시 받아 따라잡습니다.
 * - 서버가 코스 채널 구독을 거절하면(이 여행의 구성원이 아님) 그 구독을 바로 풀고, 알리고 홈으로 돌아갑니다.
 *   거절 알림에 주소(data.destination)가 오는 것은 백엔드 "구독 거절 시 연결 유지" 반영 뒤입니다.
 *   그 전 서버는 ERROR 후 연결을 끊어 어느 구독인지 알 수 없으므로, 백엔드 반영이 먼저 병합돼야 합니다.
 * 목 데이터 모드에서는 연결하지 않으므로 아무것도 받지 않습니다.
 */
export function useCourseRealtime(tripId: number) {
  const requestCoursesRefresh = useQueuedCoursesRefresh(tripId);
  const isConnected = useSocketStore(state => state.status === 'CONNECTED');
  const [isFocused, setIsFocused] = useState(false);
  // 구독이 거절된 여행 id. 같은 화면에서 다른 여행으로 바뀌면 그 여행은 정상적으로 구독하도록 여행별로 둡니다.
  const rejectedTripIdRef = useRef<number | null>(null);
  // 지금 걸린 코스 구독의 해제 함수. 거절되면 화면이 닫히기 전에 바로 풀기 위해 둡니다.
  const unsubscribeRef = useRef<(() => void) | null>(null);
  const topic = getCourseTopic(tripId);

  useFocusEffect(
    useCallback(() => {
      if (!Number.isInteger(tripId)) return;
      // 이 여행이 거절돼 홈으로 가는 중이면 다시 구독하지 않습니다.
      if (rejectedTripIdRef.current === tripId) return;
      setIsFocused(true);
      const unsubscribe = subscribeSocket<unknown>(topic, () => {
        void requestCoursesRefresh();
      });
      unsubscribeRef.current = unsubscribe;
      return () => {
        unsubscribe();
        unsubscribeRef.current = null;
        setIsFocused(false);
      };
    }, [requestCoursesRefresh, tripId, topic]),
  );

  // 보이면서 연결돼 있게 된 순간(탭에 돌아옴·다시 연결됨) 놓친 변경을 따라잡습니다.
  // 받는 중인 조회(첫 조회 등)는 이 시점 전에 옛 목록을 읽었을 수 있어, 끝난 뒤 새로 받습니다.
  useEffect(() => {
    if (isFocused && isConnected) void requestCoursesRefresh();
  }, [isFocused, isConnected, requestCoursesRefresh]);

  useSocketErrors(error => {
    if (getRejectedDestination(error.data) !== topic) return;
    if (rejectedTripIdRef.current === tripId) return;
    rejectedTripIdRef.current = tripId;
    // 구독이 남아 있으면 다시 연결될 때마다 또 요청되어 거절이 되풀이되므로, 안내보다 먼저 풉니다.
    // (해제는 두 번 불러도 됩니다. 화면이 닫힐 때 다시 불립니다)
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;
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
