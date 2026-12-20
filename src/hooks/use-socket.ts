import { useEffect, useEffectEvent } from 'react';

import { holdSocket, subscribeSocket } from '@/api/socket';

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
