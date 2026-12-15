/** 모임 멤버 (정산 대상) */
export type ExpenseMember = {
  member_id: number;
  nickname: string;
};

/** 지출 한 건. day 가 null 이면 일차에 속하지 않는 기타 지출 */
export type Expense = {
  expense_id: number;
  day: number | null;
  place_name: string;
  amount: number;
  payer_name: string;
  /** 정산에 참여한 인원 */
  participant_count: number;
};

/** GET /api/v1/trips/{tripId}/expenses */
export type GetExpensesResponse = {
  per_person_budget: number;
  member_count: number;
  expenses: Expense[];
};

/** PATCH /api/v1/trips/{tripId}/expenses/budget */
export type UpdateBudgetRequest = {
  per_person_budget: number;
};

/** POST /api/v1/trips/{tripId}/expenses */
export type CreateExpenseRequest = {
  day: number | null;
  /** 코스의 장소를 골랐을 때만. 직접 입력이면 null */
  place_id: number | null;
  place_name: string;
  amount: number;
  /** 사람별 부담 금액. 합계가 amount 와 같아야 합니다. */
  shares: { member_id: number; amount: number }[];
};

/** GET /api/v1/trips/{tripId}/expenses/members */
export type GetExpenseMembersResponse = ExpenseMember[];

/** 내가 멤버 한 명(nickname)에게 보낼 정산 한 건. 피그마 "이름에게 보내기" 기준 */
export type Settlement = {
  settlement_id: number;
  nickname: string;
  amount: number;
  is_done: boolean;
  /** 받는 사람(nickname)에게 보내는 카카오페이 송금 링크. 아직 없으면 null */
  kakao_pay_url: string | null;
};

/** GET /api/v1/trips/{tripId}/expenses/settlements */
export type GetSettlementsResponse = Settlement[];

/** PATCH /api/v1/trips/{tripId}/expenses/settlements/{settlementId} */
export type UpdateSettlementRequest = {
  is_done: boolean;
};
