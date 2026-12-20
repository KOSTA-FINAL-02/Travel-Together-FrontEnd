import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useEffectEvent, useRef } from 'react';
import { Alert } from 'react-native';

import { ErrorCode } from '@/api/error-code';
import {
  holdSocket,
  subscribeSocket,
  subscribeSocketErrors,
  type SocketError,
} from '@/api/socket';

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
 * 화면이 열려 있는 동안 나에게 온 에러(/user/queue/errors)와 서버의 연결 거절을 받습니다.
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
    isHandledRef.current = true;
    Alert.alert(
      '여행에서 나갔거나 강퇴되었어요',
      '홈으로 돌아갑니다.',
      [
        {
          text: '확인',
          onPress: () => {
            router.dismissTo('/');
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
