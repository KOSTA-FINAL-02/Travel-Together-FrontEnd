import { request } from '@/api/client';
import { getPushToken } from '@/api/push-sdk';
import { useAuthStore } from '@/stores/auth-store';
import type {
  CreatePushTokenRequest,
  GetNotificationsResponse,
  UpdateNotificationsReadRequest,
} from '@/types/notification';

/** 한 번에 받는 알림 수 */
const NOTIFICATION_PAGE_SIZE = 30;

/** 내 최근 알림을 최신순으로 받습니다. */
export function getNotifications(signal?: AbortSignal) {
  return request<GetNotificationsResponse>(
    `/notifications?size=${NOTIFICATION_PAGE_SIZE}`,
    { signal },
  );
}

/** 알림 읽음 처리 */
export function updateNotificationRead(notificationId: number) {
  return request<null>(`/notifications/${notificationId}/read`, {
    method: 'PATCH',
  });
}

/** 한 여행의 같은 종류 알림을 모두 읽음 처리합니다. 읽을 알림이 없어도 성공합니다. */
export function updateNotificationsRead(body: UpdateNotificationsReadRequest) {
  return request<null>('/notifications/read', { method: 'PATCH', body });
}

/** 이 기기의 푸시 토큰을 지금 로그인한 회원의 것으로 등록합니다. 여러 번 불러도 됩니다. */
function createPushToken(body: CreatePushTokenRequest) {
  return request<null>('/push-tokens', { method: 'POST', body });
}

/**
 * 이 기기로 푸시를 받게 합니다. 필요하면 알림 권한을 묻습니다.
 * 실패해도 앱은 그대로 쓸 수 있어 던지지 않고, 다음에 앱을 켤 때 다시 등록합니다.
 */
export async function registerPushToken(): Promise<void> {
  try {
    const token = await getPushToken();
    // 권한 창을 보는 동안 로그아웃했을 수 있습니다.
    if (token === null || useAuthStore.getState().accessToken === null) return;
    await createPushToken({ token });
  } catch (error) {
    console.warn('푸시 토큰 등록 실패', error);
  }
}
