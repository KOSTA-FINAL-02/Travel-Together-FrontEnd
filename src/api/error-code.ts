/** 백엔드 ErrorCode 와 맞춘 서버 에러 코드. 값이 바뀌면 백엔드와 함께 고칩니다. */
export const ErrorCode = {
  /** 요청 값이 잘못됨(빈 배열, 없는 구간 등) */
  INVALID_INPUT: 40000,
  /** 하루 일정에 담을 수 있는 장소 수(20곳)를 넘음 */
  COURSE_PLACE_LIMIT_EXCEEDED: 40003,
  LOGIN_FAILED: 40100,
  /** 토큰이 없거나 만료·변조됨 */
  UNAUTHORIZED: 40101,
  /** 여행에서 나갔거나 강퇴됨. 웹소켓 에러 큐로 data.trip_id 와 함께 옵니다. */
  REMOVED_FROM_TRIP: 40304,
  /** 장소가 없음 */
  PLACE_NOT_FOUND: 40405,
  /** 북마크가 없음(이미 해제됐거나 다른 여행의 북마크) */
  BOOKMARK_NOT_FOUND: 40406,
  /** 코스 장소가 없음(이미 삭제됐거나 다른 일차·여행의 장소) */
  COURSE_PLACE_NOT_FOUND: 40407,
  /** 일차가 없음(없거나 다른 여행의 일차) */
  COURSE_NOT_FOUND: 40409,
  DUPLICATE_EMAIL: 40901,
  /** 이미 북마크한 장소 */
  ALREADY_BOOKMARKED_PLACE: 40903,
} as const;
