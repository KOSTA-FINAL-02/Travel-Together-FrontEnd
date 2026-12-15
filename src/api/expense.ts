import { request } from '@/api/client';
import {
  createMockExpense,
  getMockExpenseMembers,
  getMockExpenses,
  getMockSettlements,
  updateMockBudget,
  updateMockSettlement,
} from '@/api/expense.mock';
import type {
  CreateExpenseRequest,
  Expense,
  GetExpenseMembersResponse,
  GetExpensesResponse,
  GetSettlementsResponse,
  Settlement,
  UpdateBudgetRequest,
  UpdateSettlementRequest,
} from '@/types/expense';

/** true 면 서버 대신 api/expense.mock.ts 의 임시 응답을 씁니다. (백엔드 완성 전까지) */
const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';

/** 인당 예산과 지출 목록을 조회합니다. */
export function getExpenses(tripId: number, signal?: AbortSignal) {
  if (USE_MOCK_API) return getMockExpenses();
  return request<GetExpensesResponse>(`/trips/${tripId}/expenses`, { signal });
}

/** 인당 예산을 바꿉니다. */
export function updateBudget(tripId: number, body: UpdateBudgetRequest) {
  if (USE_MOCK_API) return updateMockBudget(body.per_person_budget);
  return request<UpdateBudgetRequest>(`/trips/${tripId}/expenses/budget`, {
    method: 'PATCH',
    body,
  });
}

/** 지출을 등록합니다. */
export function createExpense(tripId: number, body: CreateExpenseRequest) {
  if (USE_MOCK_API) return createMockExpense(body);
  return request<Expense>(`/trips/${tripId}/expenses`, {
    method: 'POST',
    body,
  });
}

/** 정산 대상 멤버를 조회합니다. */
export function getExpenseMembers(tripId: number, signal?: AbortSignal) {
  if (USE_MOCK_API) return getMockExpenseMembers();
  return request<GetExpenseMembersResponse>(
    `/trips/${tripId}/expenses/members`,
    {
      signal,
    },
  );
}

/** 정산 목록을 조회합니다. */
export function getSettlements(tripId: number, signal?: AbortSignal) {
  if (USE_MOCK_API) return getMockSettlements();
  return request<GetSettlementsResponse>(
    `/trips/${tripId}/expenses/settlements`,
    { signal },
  );
}

/** 정산 한 건의 완료 여부를 바꿉니다. */
export function updateSettlement(
  tripId: number,
  settlementId: number,
  body: UpdateSettlementRequest,
) {
  if (USE_MOCK_API) return updateMockSettlement(settlementId, body.is_done);
  return request<Settlement>(
    `/trips/${tripId}/expenses/settlements/${settlementId}`,
    { method: 'PATCH', body },
  );
}
