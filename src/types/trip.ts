export type TripCompanion = '혼자' | '친구와 함께';

export type Destination = {
  sido: string;
  /** 세종처럼 시·군·구가 없으면 null */
  sigungu: string | null;
};

/** 모임 생성 채팅에서 모으는 값 */
export type TripForm = {
  tripName: string;
  companion: TripCompanion;
  /** 여행 일수. 당일치기는 1 */
  duration: number;
  destination: Destination;
  /** 1인 예산(만원). 정하지 않았으면 null */
  budget: number | null;
};
