import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { Alert } from 'react-native';

import { ErrorCode } from '@/api/error-code';
import {
  holdSocket,
  isSocketError,
  subscribeSocket,
  subscribeSocketErrors,
  type SocketError,
} from '@/api/socket';
import { clearAssistantCache } from '@/hooks/use-assistant';
import { clearExpenseCache } from '@/hooks/use-expense';
import { isTripDeletedByMe } from '@/hooks/use-trip';

/**
 * 이 화면이 열려 있는 동안 웹소켓 연결을 유지합니다. 여행방 레이아웃에서 부릅니다.
 * 같은 화면이 여러 개 겹쳐 열려도 연결은 하나입니다.
 */
export function useSocketConnection() {
  useEffect(() => holdSocket(), []);
}

/**
 * 화면이 열려 있는 동안 destination 을 구독합니다. 다시 연결되면 저절로 다시 겁니다.
 * onMessage 가 바뀌어도 다시 구독하지 않고, 항상 최신 함수를 부릅니다.
 */
export function useSocketSubscription<T>(
  destination: string,
  onMessage: (body: T) => void,
) {
  const handleMessage = useEffectEvent(onMessage);

  useEffect(
    () => subscribeSocket<T>(destination, body => handleMessage(body)),
    [destination],
  );
}

/**
 * 화면이 열려 있는 동안 나에게 온 공통 알림(/user/queue/errors)과 서버의 연결 거절을 받습니다.
 * onError 가 바뀌어도 다시 등록하지 않고, 항상 최신 함수를 부릅니다.
 */
export function useSocketErrors(
  onError: (error: SocketError, isConnectionError: boolean) => void,
) {
  const handleError = useEffectEvent(onError);

  useEffect(
    () =>
      subscribeSocketErrors((error, isConnectionError) =>
        handleError(error, isConnectionError),
      ),
    [],
  );
}

/**
 * 화면이 열려 있는 동안 기능별 에러 큐(/user/queue/{기능}-errors)를 구독합니다.
 * 그 기능으로 보낸 것이 실패하면 서버가 이 큐로 알려 줍니다. 에러 형식이 아닌 메시지는 버립니다.
 * 서버가 구독을 허용한 큐만 넘깁니다. 허용하지 않은 주소를 구독하면 서버가 연결을 끊습니다.
 */
export function useSocketErrorQueue(
  destination: string,
  onError: (error: SocketError) => void,
) {
  useSocketSubscription<unknown>(destination, body => {
    if (isSocketError(body)) onError(body);
  });
}

/**
 * 이 여행에서 나갔거나 강퇴되면(40304) 알리고 홈으로 돌아갑니다. 여행방 레이아웃에서 부릅니다.
 * 다른 기기에서 나간 경우도 서버가 같은 에러를 보냅니다.
 */
export function useRemovedFromTrip(tripId: string) {
  const queryClient = useQueryClient();
  const isHandledRef = useRef(false);

  useSocketErrors(error => {
    if (error.code !== ErrorCode.REMOVED_FROM_TRIP) return;
    if (getTripId(error.data) !== Number(tripId) || isHandledRef.current) {
      return;
    }
    // 서버는 여행을 삭제한 방장에게도 같은 에러를 보냅니다. 이때는 상세 화면이 삭제했다고 알리고 홈으로 보냅니다.
    if (isTripDeletedByMe(queryClient, tripId)) return;
    isHandledRef.current = true;
    Alert.alert(
      '여행에서 나갔거나 내보내졌어요',
      '홈으로 돌아가요.',
      [
        {
          text: '확인',
          onPress: () => {
            router.dismissTo('/');
            // 화면을 벗어난 뒤에 지워야 열린 화면이 다시 받으려 하지 않습니다.
            clearAssistantCache(queryClient, Number(tripId));
            clearExpenseCache(queryClient, Number(tripId));
            void queryClient.invalidateQueries({ queryKey: ['trip', 'list'] });
          },
        },
      ],
      { cancelable: false },
    );
  });
}

function getTripId(data: unknown) {
  if (typeof data !== 'object' || data === null) return undefined;
  const { trip_id: tripId } = data as { trip_id?: unknown };
  return typeof tripId === 'number' ? tripId : undefined;
}
