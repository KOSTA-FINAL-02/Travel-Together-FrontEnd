// 요청·응답 필드 이름은 서버 그대로 적습니다.
import type { CourseSection } from '@/types/course';

export type CreateAssistantMessageRequest = {
  /** 1000자까지 */
  content: string;
};

/** AI 비서가 제안한 일정. 등록 버튼을 눌러야 코스에 담깁니다. */
export type CoursePlan = {
  days: {
    course_id: number;
    day: number;
    /** 'YYYY-MM-DD'. 여행 날짜가 정해지기 전에는 null */
    date: string | null;
    places: {
      place_id: number;
      place_name: string;
      address: string | null;
      section: CourseSection;
      reason: string | null;
    }[];
  }[];
};

/** AI 비서가 코스 동선 근처에서 추천한 장소 */
export type RecommendedPlace = {
  place_id: number;
  place_name: string;
  address: string | null;
  thumbnail_url: string | null;
  /** 가까운 장소가 담긴 일차 */
  day: number;
  /** 그 일차 코스에서 가장 가까운 장소 */
  near_place_name: string;
  /** near_place_name까지의 직선거리 */
  distance_meters: number;
  is_bookmarked: boolean;
  review_count: number;
  /** 많이 선택된 리뷰 태그. 2개까지 */
  review_chips: string[];
};

/** AI 비서의 답 */
export type CreateAssistantMessageResponse = {
  content: string;
  /** 이번 답에서 일정을 제안하지 않았으면 null */
  course_plan: CoursePlan | null;
  /** 이번 답에서 장소를 추천하지 않았으면 null */
  recommended_places: RecommendedPlace[] | null;
};

/** 저장된 대화. 오래된 것부터 옵니다. */
export type GetAssistantMessagesResponse = {
  message_id: string;
  is_mine: boolean;
  content: string;
  /** 시간대가 있는 시각. 예: 2026-12-21T03:19:37.585Z */
  created_at: string;
  course_plan: CoursePlan | null;
  recommended_places: RecommendedPlace[] | null;
}[];

/** 화면에 보이는 대화 한 줄 */
export type AssistantMessage = {
  id: string;
  /** 내가 한 질문이면 true, AI 비서의 답이면 false */
  isMine: boolean;
  content: string;
  /** 화면에 보여 줄 시각. 예: 12:33 */
  sentAt: string;
  /** 생성 시각(ms). 화면에서만 보여 주는 인사와 대기 말에는 없습니다. */
  createdAt?: number;
  coursePlan?: CoursePlan;
  recommendedPlaces?: RecommendedPlace[];
  /** 제안한 일정을 코스에 등록했으면 true */
  isPlanRegistered?: boolean;
  /** 등록 요청을 보냈지만 서버에 반영됐는지 알 수 없는 상태 */
  isPlanUnconfirmed?: boolean;
};
