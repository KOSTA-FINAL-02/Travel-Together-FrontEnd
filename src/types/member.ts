// 필드 이름은 서버 그대로 snake_case 로 적습니다.
export type CreateMemberRequest = {
  email: string;
  password: string;
  nickname: string;
};

export type LoginMemberRequest = {
  email: string;
  password: string;
};

export type LoginMemberResponse = {
  member_id: number;
  nickname: string;
};
