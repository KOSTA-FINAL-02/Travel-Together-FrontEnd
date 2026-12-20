export type TripCompanion = '혼자' | '친구와 함께';

export type Destination = {
  regionId: number;
  /** 시·도 */
  groupName: string;
  /** 시·군·구. 세종은 시·도 이름과 같습니다. */
  regionName: string;
};

/** 모임 생성 채팅에서 모으는 값 */
export type TripForm = {
  tripName: string;
  companion: TripCompanion;
  /** 여행 일수. 당일치기는 1 */
  duration: number;
  /** 지금은 받지 않습니다. */
  destination?: Destination;
  /** 1인 예산(만원). 정하지 않았으면 null */
  budget: number | null;
};

export type CreateTripRequest = {
  trip_name: string;
  duration: number;
};

export type CreateTripResponse = {
  trip_id: number;
  trip_name: string;
  duration: number;
  /** 날짜를 정하기 전에는 null */
  start_date: string | null;
  end_date: string | null;
  /** 지역을 정하지 않았으면 null */
  region_id: number | null;
  region_name: string | null;
  invitation_code: string;
};

/** 상세 조회 응답은 지금 생성 응답과 항목이 같습니다. */
export type GetTripResponse = CreateTripResponse;

export type UpdateTripRequest = {
  trip_name: string;
};

export type UpdateTripResponse = Pick<
  GetTripResponse,
  'trip_id' | 'trip_name' | 'start_date' | 'end_date'
>;

export type TripStatus = 'UPCOMING' | 'COMPLETED';

export type TripRole = 'HOST' | 'GUEST';

export type TripMemberSummary = {
  member_id: number;
  nickname: string;
  role: TripRole;
};

/** 내 여행 목록의 한 항목 */
export type TripListItem = {
  trip_id: number;
  trip_name: string;
  duration: number;
  /** 날짜를 정하기 전에는 null */
  start_date: string | null;
  end_date: string | null;
  /** 지역을 정하지 않았으면 null */
  region_id: number | null;
  region_name: string | null;
  status: TripStatus;
  trip_members: TripMemberSummary[];
};

export type GetTripsResponse = TripListItem[];
