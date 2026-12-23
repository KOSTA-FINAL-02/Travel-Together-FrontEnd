/** 알림 종류. 채팅(CHAT_MESSAGE)은 푸시로만 오고 알림 목록에는 없습니다. */
export type NotificationType =
  'VOTE_CREATED' | 'EXPENSE_CREATED' | 'SETTLEMENT_COMPLETED' | 'CHAT_MESSAGE';

/** 알림 목록의 한 항목 */
export type NotificationItem = {
  notification_id: number;
  trip_id: number;
  trip_name: string;
  notification_type: NotificationType;
  /** 투표·지출 id. 정산 알림은 null */
  target_id: number | null;
  content: string;
  /** 읽은 시각. 안 읽었으면 null */
  read_at: string | null;
  created_at: string;
};

/** 최신순 */
export type GetNotificationsResponse = NotificationItem[];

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
