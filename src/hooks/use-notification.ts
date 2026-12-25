import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useFocusEffect, type Href } from 'expo-router';
import { useCallback } from 'react';

import {
  getNotifications,
  updateNotificationRead,
  updateNotificationsRead,
} from '@/api/notification';
import type {
  NotificationType,
  UpdateNotificationsReadRequest,
} from '@/types/notification';

const NOTIFICATION_LIST_KEY = ['notification', 'list'];

/** 홈에 보여 주는 안 읽은 알림의 최대 개수 */
const MAX_UNREAD_COUNT = 5;

/** 알림이나 푸시를 눌렀을 때 여는 화면 */
export function getNotificationHref(
  type: NotificationType,
  tripId: number,
): Href {
  const params = { tripId: String(tripId) };
  switch (type) {
    case 'VOTE_CREATED':
      return { pathname: '/trips/[tripId]/votes', params };
    case 'EXPENSE_CREATED':
      return { pathname: '/trips/[tripId]/expenses', params };
    case 'SETTLEMENT_COMPLETED':
      return { pathname: '/trips/[tripId]/expenses/settle', params };
    case 'WEATHER_RECOMMENDED':
      return { pathname: '/trips/[tripId]/chatbot', params };
    case 'CHAT_MESSAGE':
      return { pathname: '/trips/[tripId]/chat', params };
  }
}

export function refreshNotifications(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: NOTIFICATION_LIST_KEY });
}

/** 최근 알림 중 안 읽은 것만 최신순으로 돌려줍니다. 화면이 보일 때마다 다시 받습니다. */
export function useUnreadNotifications() {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      void refreshNotifications(queryClient);
    }, [queryClient]),
  );

  return useQuery({
    queryKey: NOTIFICATION_LIST_KEY,
    queryFn: ({ signal }) => getNotifications(signal),
    select: notifications =>
      notifications
        .filter(notification => notification.read_at === null)
        .slice(0, MAX_UNREAD_COUNT),
  });
}

/** 이 여행의 가장 최근 날씨 추천 알림. 읽은 것도 포함하고, 화면이 보일 때마다 다시 받습니다. */
export function useLatestWeatherNotification(tripId: number) {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      void refreshNotifications(queryClient);
    }, [queryClient]),
  );

  return useQuery({
    queryKey: NOTIFICATION_LIST_KEY,
    queryFn: ({ signal }) => getNotifications(signal),
    select: notifications =>
      notifications.find(
        notification =>
          notification.trip_id === tripId &&
          notification.notification_type === 'WEATHER_RECOMMENDED',
      ),
  });
}

/** 알림을 읽음 처리합니다. 실패해도 목록을 다시 받아 서버와 맞춥니다. */
export function useReadNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateNotificationRead,
    onSettled: () => refreshNotifications(queryClient),
  });
}

/**
 * 화면이 보일 때마다 그 화면에서 확인하는 알림을 모두 읽음 처리합니다.
 * 실패해도 화면은 그대로 쓸 수 있어 알리지 않고, 다음에 화면이 보일 때 다시 보냅니다.
 */
export function useReadNotificationsOnFocus(
  tripId: number,
  type: UpdateNotificationsReadRequest['notification_type'],
) {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      if (!Number.isInteger(tripId)) return;
      void updateNotificationsRead({
        trip_id: tripId,
        notification_type: type,
      }).then(
        () => refreshNotifications(queryClient),
        () => undefined,
      );
    }, [queryClient, tripId, type]),
  );
}
