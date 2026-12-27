/** 백엔드 ErrorCode 와 맞춘 서버 에러 코드. 값이 바뀌면 백엔드와 함께 고칩니다. */
export const ErrorCode = {
  /** 요청 값이 잘못됨(빈 배열, 없는 구간 등) */
  INVALID_INPUT: 40000,
  /** 권한이 없음(여행 구성원이 아닌 경우 포함) */
  FORBIDDEN: 40300,
  /** 지역이 없음 */
  REGION_NOT_FOUND: 40402,
  /** 여행이 없음 */
  TRIP_NOT_FOUND: 40403,
  /** 하루 일정에 담을 수 있는 장소 수(20곳)를 넘음 */
  COURSE_PLACE_LIMIT_EXCEEDED: 40003,
  /** 초대 코드가 없거나 맞지 않음 */
  INVALID_INVITATION_CODE: 40001,
  /** 비밀번호 변경에서 현재 비밀번호가 틀림 */
  WRONG_PASSWORD: 40009,
  /** 후기·채팅·닉네임 등에 부적절한 표현이 들어 있음 */
  INAPPROPRIATE_CONTENT: 40010,
  LOGIN_FAILED: 40100,
  /** 토큰이 없거나 만료·변조됨 */
  UNAUTHORIZED: 40101,
  /** 리프레시 토큰이 만료됐거나 이미 쓰였음. 다시 로그인해야 합니다. */
  INVALID_REFRESH_TOKEN: 40103,
  /** 나갔거나 내보내진 여행에는 다시 참여할 수 없음 */
  CANNOT_REJOIN: 40303,
  /** 방장은 여행에서 나갈 수 없음 */
  HOST_CANNOT_LEAVE: 40301,
  /** 방장만 구성원을 내보낼 수 있음 */
  GUEST_CANNOT_KICK: 40302,
  /** 여행에서 나갔거나 강퇴됨. 웹소켓 에러 큐로 data.trip_id 와 함께 옵니다. */
  REMOVED_FROM_TRIP: 40304,
  /** 이용이 정지된 회원은 로그인할 수 없음 */
  SUSPENDED_MEMBER: 40306,
  /** 여행에 참여 중인 구성원이 아님(이미 나갔거나 내보내짐) */
  TRIP_MEMBER_NOT_FOUND: 40404,
  /** 리뷰가 없음(이미 삭제됨) */
  REVIEW_NOT_FOUND: 40408,
  /** 장소가 없음 */
  PLACE_NOT_FOUND: 40405,
  /** 북마크가 없음(이미 해제됐거나 다른 여행의 북마크) */
  BOOKMARK_NOT_FOUND: 40406,
  /** 코스 장소가 없음(이미 삭제됐거나 다른 일차·여행의 장소) */
  COURSE_PLACE_NOT_FOUND: 40407,
  /** 일차가 없음(없거나 다른 여행의 일차) */
  COURSE_NOT_FOUND: 40409,
  DUPLICATE_EMAIL: 40901,
  /** 이미 참여 중인 여행 */
  ALREADY_JOINED: 40902,
  /** 이미 북마크한 장소 */
  ALREADY_BOOKMARKED_PLACE: 40903,
  /** 마감된 투표에는 투표할 수 없음 */
  VOTE_ENDED: 40904,
  /** 지출이 연결된 코스 장소는 삭제할 수 없음(지출을 지우거나 연결을 풀어야 함) */
  COURSE_PLACE_HAS_EXPENSE: 40905,
  /** AI 일정 카드를 만든 뒤 여행 날짜나 지역이 바뀜 */
  COURSE_PLAN_OUTDATED: 40906,
  /** 투표 마감 시각이 이미 지남 */
  INVALID_VOTE_END_AT: 40007,
  /** 분담 금액의 합계가 지출 금액과 다름 */
  INVALID_SPLIT_AMOUNT: 40004,
  /** 분담자가 현재 구성원이 아니거나 중복됨 */
  INVALID_SPLIT_MEMBER: 40005,
  /** 지출이 없음 */
  EXPENSE_NOT_FOUND: 40410,
  /** 정산 내역이 없음 */
  SETTLEMENT_NOT_FOUND: 40412,
  /** 알림이 없음(여행에서 나가 지워졌거나 다른 회원의 알림) */
  NOTIFICATION_NOT_FOUND: 40413,
  /** 신고할 채팅 메시지가 없음 */
  MESSAGE_NOT_FOUND: 40414,
  /** 이미 신고한 글 */
  ALREADY_REPORTED: 40908,
  /** 정산이 완료된 지출은 삭제할 수 없음 */
  SETTLED_EXPENSE: 40907,
} as const;
