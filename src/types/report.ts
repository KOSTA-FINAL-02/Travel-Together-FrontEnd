// 필드 이름은 서버 그대로 snake_case 로 적습니다.

export type ReportReason =
  'SPAM' | 'ABUSE' | 'HATE' | 'SEXUAL' | 'PRIVACY' | 'FALSE_INFO' | 'ETC';

/**
 * 신고할 글. 후기와 채팅은 서버가 id 로 내용을 찾아 남깁니다.
 * AI 비서의 답은 방금 받은 것에 서버 id 가 없어 내용을 함께 보냅니다.
 */
export type ReportTarget =
  | { target_type: 'REVIEW' | 'MESSAGE'; target_id: number }
  | { target_type: 'ASSISTANT_MESSAGE'; trip_id: number; content: string };

export type CreateReportRequest = ReportTarget & {
  reason: ReportReason;
  /** 500자까지. 적지 않았으면 보내지 않습니다. */
  detail?: string;
};

/** 만들어진 신고의 id */
export type CreateReportResponse = number;
