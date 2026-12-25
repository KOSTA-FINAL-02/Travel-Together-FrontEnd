/** 알림 종류. 채팅(CHAT_MESSAGE)은 푸시로만 오고 알림 목록에는 없습니다. */
export type NotificationType =
  | 'VOTE_CREATED'
  | 'EXPENSE_CREATED'
  | 'SETTLEMENT_COMPLETED'
  | 'WEATHER_RECOMMENDED'
  | 'CHAT_MESSAGE';

/** 알림 목록의 한 항목 */
export type NotificationItem = {
  notification_id: number;
  trip_id: number;
  trip_name: string;
  notification_type: NotificationType;
  /** 투표·지출·일차(course) id. 정산 알림은 null */
  target_id: number | null;
  content: string;
  /** 읽은 시각. 안 읽었으면 null */
  read_at: string | null;
  created_at: string;
};

/** 최신순 */
export type GetNotificationsResponse = NotificationItem[];

/** 한 여행의 같은 종류 알림을 모두 읽음 처리하는 요청. 채팅은 알림 목록에 없어 뺐습니다. */
export type UpdateNotificationsReadRequest = {
  trip_id: number;
  notification_type: Exclude<NotificationType, 'CHAT_MESSAGE'>;
};

export type CreatePushTokenRequest = {
  /** ExponentPushToken[...] */
  token: string;
};

/** 푸시에 실려 오는 값. 지금 화면 이동에 쓰지 않는 target_id 는 뺐습니다. */
export type PushData = {
  notification_type: NotificationType;
  trip_id: number;
  /** 채팅 푸시에는 없습니다. */
  notification_id: number | null;
};
