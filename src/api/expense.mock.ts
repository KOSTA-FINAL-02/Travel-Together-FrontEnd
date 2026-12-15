import type {
  CreateExpenseRequest,
  Expense,
  GetExpenseMembersResponse,
  GetExpensesResponse,
  GetSettlementsResponse,
  Settlement,
} from '@/types/expense';

/**
 * 백엔드 지출 API가 생기기 전까지 쓰는 임시 응답입니다.
 * .env.local 에 EXPO_PUBLIC_USE_MOCK_API=true 를 넣으면 api/expense.ts 가 이 값을 돌려줍니다.
 * 앱을 다시 시작하면 처음 값으로 돌아갑니다.
 */
const MEMBERS: GetExpenseMembersResponse = [
  { member_id: 1, nickname: '나' },
  { member_id: 2, nickname: '서연' },
  { member_id: 3, nickname: '민준' },
  { member_id: 4, nickname: '지우' },
];

let perPersonBudget = 300000;
let nextExpenseId = 100;

const expenses: Expense[] = [
  {
    expense_id: 1,
    day: 1,
    place_name: '제주공항 렌터카',
    amount: 120000,
    payer_name: '서연',
    participant_count: 4,
  },
  {
    expense_id: 2,
    day: 1,
    place_name: '동문시장',
    amount: 86000,
    payer_name: '민준',
    participant_count: 4,
  },
  {
    expense_id: 3,
    day: 2,
    place_name: '함덕해수욕장 카페',
    amount: 40000,
    payer_name: '지우',
    participant_count: 3,
  },
  {
    expense_id: 4,
    day: 2,
    place_name: '흑돼지 저녁',
    amount: 280000,
    payer_name: '서연',
    participant_count: 4,
  },
  {
    expense_id: 5,
    day: null,
    place_name: '주차비',
    amount: 120000,
    payer_name: '나',
    participant_count: 4,
  },
];

const settlements: Settlement[] = [
  {
    settlement_id: 1,
    nickname: '서연',
    amount: 120000,
    is_done: false,
    kakao_pay_url: 'https://www.kakaopay.com',
  },
  {
    settlement_id: 2,
    nickname: '민준',
    amount: 120000,
    is_done: false,
    kakao_pay_url: 'https://www.kakaopay.com',
  },
  {
    settlement_id: 3,
    nickname: '지우',
    amount: 120000,
    is_done: true,
    kakao_pay_url: null,
  },
];

export async function getMockExpenses(): Promise<GetExpensesResponse> {
  return {
    per_person_budget: perPersonBudget,
    member_count: MEMBERS.length,
    expenses: [...expenses],
  };
}

export async function updateMockBudget(value: number) {
  perPersonBudget = value;
  return { per_person_budget: value };
}

export async function createMockExpense(body: CreateExpenseRequest) {
  const expense: Expense = {
    expense_id: nextExpenseId++,
    day: body.day,
    place_name: body.place_name,
    amount: body.amount,
    payer_name: '나',
    participant_count: body.shares.filter(share => share.amount > 0).length,
  };
  expenses.push(expense);
  return expense;
}

export async function getMockExpenseMembers() {
  return [...MEMBERS];
}

export async function getMockSettlements(): Promise<GetSettlementsResponse> {
  return settlements.map(settlement => ({ ...settlement }));
}

export async function updateMockSettlement(
  settlementId: number,
  isDone: boolean,
) {
  const target = settlements.find(item => item.settlement_id === settlementId);
  if (target) target.is_done = isDone;
  return target;
}
