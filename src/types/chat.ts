// 필드 이름은 서버 그대로 snake_case 로 적습니다.

/**
 * 메시지 종류. SYSTEM 은 여행 참여·나가기처럼 서버가 남기는 알림입니다.
 * VOTE 는 투표를 만들면 만든 사람의 메시지로 오고, content 가 투표 제목입니다.
 */
export type MessageType = 'TEXT' | 'SYSTEM' | 'VOTE';

/** 채팅 메시지. 이전 메시지 조회와 실시간 전송이 같은 형식을 씁니다. */
export type ChatMessage = {
  message_id: number;
  /** 보낸 회원. SYSTEM 메시지는 null */
  member_id: number | null;
  /** SYSTEM 메시지는 null */
  nickname: string | null;
  message_type: MessageType;
  content: string;
  /** 서버 시각(시간대 없음). 예: 2026-12-20T12:30:00 */
  created_at: string;
};

/** 오래된 것부터 최신 순입니다. */
export type GetMessagesResponse = ChatMessage[];

/** 메시지 보내기. content 는 1~1000자입니다. */
export type CreateMessageRequest = {
  content: string;
};
