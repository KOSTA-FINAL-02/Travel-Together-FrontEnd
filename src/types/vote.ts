// 필드 이름은 서버 그대로 snake_case 로 적습니다.

/** 투표 종류. PROS_CONS 는 찬성·반대, PLACE 는 장소 여러 개, FREE 는 자유 항목입니다. */
export type VoteType = 'PROS_CONS' | 'PLACE' | 'FREE';

/** 카드에 보이는 장소 정보. 지역·분류가 없는 장소는 그 값이 null 입니다. */
export type VotePlace = {
  place_id: number;
  place_name: string;
  thumbnail_url: string | null;
  region_name: string | null;
  category_name: string | null;
};

/** 투표 항목과 결과. PROS_CONS 는 서버가 만든 '찬성'·'반대' 두 항목입니다. */
export type VoteOption = {
  vote_option_id: number;
  content: string | null;
  /** PLACE 투표의 항목만 있습니다. */
  place: VotePlace | null;
  choice_count: number;
  /** 내가 고른 항목 */
  is_selected: boolean;
  /** 마감된 투표에서 가장 많이 득표한 항목. 동점이면 모두, 0표면 없습니다. */
  is_winner: boolean;
};

/** 투표 목록의 카드 한 장. participant_count / member_count 가 카드의 "3/4" 입니다. */
export type Vote = {
  vote_id: number;
  vote_type: VoteType;
  title: string;
  description: string | null;
  place: VotePlace | null;
  allow_multiple: boolean;
  /** 서버 시각(시간대 없음). 예: 2026-12-24T22:00:00 */
  end_at: string;
  is_ended: boolean;
  participant_count: number;
  member_count: number;
  is_voted: boolean;
  creator_nickname: string;
  created_at: string;
  options: VoteOption[];
};

/** 진행 중인 투표는 마감이 가까운 순, 마감된 투표는 최근에 마감된 순입니다. */
export type GetVotesResponse = Vote[];

/**
 * 투표 만들기. PROS_CONS 는 항목을 서버가 찬성·반대로 만들어 options 를 보내지 않습니다.
 * end_at 을 보내지 않으면 만든 때부터 7일 뒤에 마감합니다.
 */
export type CreateVoteRequest = {
  title: string;
  vote_type: VoteType;
  description?: string;
  place_id?: number;
  end_at?: string;
  allow_multiple: boolean;
};

/** 만든 투표의 vote_id */
export type CreateVoteResponse = number;

/** 투표하기. 다시 보내면 이전 선택을 이 목록으로 바꿉니다. */
export type CreateVoteChoiceRequest = {
  vote_option_ids: number[];
};
