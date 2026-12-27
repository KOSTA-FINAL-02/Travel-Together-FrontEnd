// 필드 이름은 서버 그대로 snake_case 로 적습니다.
export type CreateMemberRequest = {
  email: string;
  password: string;
  nickname: string;
};

/** 가입한 회원의 id */
export type CreateMemberResponse = number;

export type LoginMemberRequest = {
  email: string;
  password: string;
};

/** 카카오 SDK 에서 받은 액세스 토큰 */
export type LoginKakaoMemberRequest = {
  access_token: string;
};

/** Apple 에서 받은 인증 코드. 이름은 처음 로그인할 때만 있습니다. */
export type LoginAppleMemberRequest = {
  authorization_code: string;
  name?: string;
};

export type LoginMemberResponse = {
  member_id: number;
  nickname: string;
  access_token: string;
  refresh_token: string;
};

/** 새로 발급된 두 토큰. 이전 리프레시 토큰은 더 쓸 수 없습니다. */
export type ReissueTokenResponse = {
  access_token: string;
  refresh_token: string;
};

export type LogoutMemberRequest = {
  refresh_token: string;
};

/** 내 정보. 아직 입력하지 않은 값은 null 입니다. 카카오·Apple 회원은 email 도 null 입니다. */
export type GetMemberResponse = {
  email: string | null;
  nickname: string;
  member_name: string | null;
  bank_code: string | null;
  account_num: string | null;
};

/** member_name, bank_code, account_num 은 함께 보내거나 모두 뺍니다. */
export type UpdateMemberRequest = {
  nickname: string;
  member_name?: string;
  bank_code?: string;
  account_num?: string;
};

export type UpdateMemberPasswordRequest = {
  current_password: string;
  new_password: string;
};

/** 내가 차단한 회원 한 명 */
export type MemberBlock = {
  member_id: number;
  nickname: string;
  created_at: string;
};

/** 최근에 차단한 순서입니다. */
export type GetBlocksResponse = MemberBlock[];

export type CreateBlockRequest = {
  member_id: number;
};
