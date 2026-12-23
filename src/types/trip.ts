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
};

export type CreateTripRequest = {
  trip_name: string;
  duration: number;
};

/** 만든 여행의 id. 정보는 이 id 로 다시 조회합니다. */
export type CreateTripResponse = number;

/** 바꿀 값만 보냅니다. 날짜는 시작일과 종료일을 함께 보내고, 일수가 여행 일수와 같아야 합니다. */
/** 초대 코드로 여행에 참여하는 요청 */
export type JoinTripRequest = {
  invitation_code: string;
};

/** 참여한 여행의 id */
export type JoinTripResponse = number;

export type UpdateTripRequest = {
  trip_name?: string;
  /** YYYY-MM-DD */
  start_date?: string;
  end_date?: string;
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

/** 여행 단건 조회 응답 */
export type GetTripResponse = TripListItem & {
  /** 방장에게만 내려옵니다. */
  invitation_code: string | null;
};

/** 초대받은 여행 미리보기. 참여 전이라 카드에 보여 줄 값만 옵니다. */
export type GetInviteTripResponse = {
  trip_name: string;
  /** 날짜를 정하기 전에는 null */
  start_date: string | null;
  end_date: string | null;
};

/** 내가 갈 수 있는 날짜 전체. 기존에 저장한 날짜를 이 값으로 바꿉니다. */
export type UpdateAvailableDatesRequest = {
  /** YYYY-MM-DD */
  dates: string[];
};

/** 이 여행방의 채팅 푸시를 받을지 */
export type UpdateChatNotificationRequest = {
  enabled: boolean;
};

/** 구성원 한 명이 갈 수 있다고 고른 날짜 */
export type MemberAvailableDates = {
  trip_member_id: number;
  member_id: number;
  nickname: string;
  /** YYYY-MM-DD, 빠른 날부터 */
  dates: string[];
};

/** 여행 구성원 전원의 가능한 날짜 */
export type GetAvailableDatesResponse = MemberAvailableDates[];
