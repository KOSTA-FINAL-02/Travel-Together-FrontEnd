import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';

import { registerPushToken, updateNotificationRead } from '@/api/notification';
import { subscribePush } from '@/api/push-sdk';
import { queryClient } from '@/api/query-client';
import {
  getNotificationHref,
  refreshNotifications,
} from '@/hooks/use-notification';
import { useAuthStore } from '@/stores/auth-store';
import type { PushData } from '@/types/notification';

function handlePress({
  notification_type,
  trip_id,
  notification_id,
}: PushData) {
  // 로그아웃해도 푸시는 옵니다. 여행 화면은 열 수 없으므로 로그인 화면을 엽니다.
  if (useAuthStore.getState().accessToken === null) {
    router.navigate('/login');
    return;
  }
  if (notification_id !== null) {
    void updateNotificationRead(notification_id)
      .catch(() => undefined)
      .then(() => refreshNotifications(queryClient));
  }
  // 같은 여행의 같은 화면이 이미 열려 있으면 또 쌓지 않고 그 화면을 맨 위로 옮깁니다.
  // 작성 중이던 화면은 닫지 않고 그 아래에 남깁니다.
  router.push(getNotificationHref(notification_type, trip_id), {
    dangerouslySingular: true,
  });
}

/**
 * 로그인하면(자동 로그인 포함) 이 기기의 푸시 토큰을 등록하고, 푸시를 누르면 해당 화면을 엽니다.
 * 루트 레이아웃에서 한 번만 부릅니다. isReady 는 화면을 이동할 수 있게 된 때입니다.
 */
export function usePushNotification(isReady: boolean) {
  const memberId = useAuthStore(state => state.memberId);
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    if (isReady && memberId !== null) void registerPushToken();
  }, [isReady, memberId]);

  useEffect(() => {
    if (!isReady) return;
    return subscribePush({
      onReceive: data => {
        if (data?.notification_type !== 'CHAT_MESSAGE') {
          void refreshNotifications(queryClient);
          return true;
        }
        // 지금 보고 있는 채팅방의 메시지는 화면에 바로 나오므로 배너를 띄우지 않습니다.
        return pathnameRef.current !== `/trips/${data.trip_id}/chat`;
      },
      onPress: handlePress,
    });
  }, [isReady]);
}
