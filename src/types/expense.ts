export type ExpenseSplit = {
  member_id: number;
  nickname: string;
  amount: number;
  /** null 이면 미정산 */
  ended_at: string | null;
};

export type Expense = {
  expense_id: number;
  payer_id: number;
  payer_nickname: string;
  title: string | null;
  amount: number;
  /** YYYY-MM-DD. 기타 지출이거나 여행 날짜를 정하기 전에 등록했으면 null */
  date: string | null;
  course_place_id: number | null;
  /** 결제자 본인과 0원 분담자는 빠집니다. */
  splits: ExpenseSplit[];
};

/** GET /api/v1/trips/{tripId}/expenses */
export type GetExpensesResponse = Expense[];

/** GET /api/v1/trips/{tripId}/expenses/summary. 내 기준 값입니다. */
export type GetExpenseSummaryResponse = {
  spent_amount: number;
  budget: number;
  /** 퍼센트 정수. 예산이 0이면 0 */
  usage_rate: number;
};

/** POST /api/v1/trips/{tripId}/expenses */
export type CreateExpenseRequest = {
  /** 100자 이하 */
  title: string;
  /** 1 이상 정수 */
  amount: number;
  /** YYYY-MM-DD. 고른 일차의 날짜. 기타이거나 여행 날짜를 정하기 전이면 null */
  date: string | null;
  /** 코스의 장소를 골랐을 때만. 직접 입력이면 null */
  course_place_id: number | null;
  /** 사람별 부담 금액. 합계가 amount 와 같아야 합니다. */
  split_with_user_id: { member_id: number; amount: number }[];
};

/** 등록한 지출 id */
export type CreateExpenseResponse = number;

/** PATCH /api/v1/trips/{tripId}/budget. 내 예산입니다. */
export type UpdateBudgetRequest = {
  budget: number;
};

/** 저장한 예산 */
export type UpdateBudgetResponse = number;

/** 나 기준 방향: 받을 돈, 보낼 돈, 0원 */
export type SettlementDirection = 'RECEIVE' | 'SEND' | 'NONE';

/** 상대 한 명과의 정산 */
export type Settlement = {
  /** 상대 */
  member_id: number;
  nickname: string;
  direction: SettlementDirection;
  /** 상계한 순액 */
  amount: number;
  completed: boolean;
  /** 아래 셋은 아직 보내지 않은 SEND 항목이 있을 때만 값이 있습니다. */
  member_name: string | null;
  bank_code: string | null;
  account_num: string | null;
  items: {
    settlement_id: number;
    expense_id: number;
    title: string | null;
    date: string | null;
    amount: number;
    direction: SettlementDirection;
    ended_at: string | null;
  }[];
};

/** GET /api/v1/trips/{tripId}/settlements */
export type GetSettlementsResponse = Settlement[];

/** PATCH /api/v1/trips/{tripId}/settlements/{memberId} */
export type UpdateSettlementRequest = {
  completed: boolean;
};
