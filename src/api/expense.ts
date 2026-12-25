import { request } from '@/api/client';
import type {
  CreateExpenseRequest,
  CreateExpenseResponse,
  GetExpenseSummaryResponse,
  GetExpensesResponse,
  GetSettlementsResponse,
  UpdateBudgetRequest,
  UpdateBudgetResponse,
  UpdateSettlementRequest,
} from '@/types/expense';

/** 여행의 지출 목록을 조회합니다. */
export function getExpenses(tripId: number, signal?: AbortSignal) {
  return request<GetExpensesResponse>(`/trips/${tripId}/expenses`, { signal });
}

/** 내가 쓴 돈, 내 예산, 사용 비율을 조회합니다. */
export function getExpenseSummary(tripId: number, signal?: AbortSignal) {
  return request<GetExpenseSummaryResponse>(
    `/trips/${tripId}/expenses/summary`,
    { signal },
  );
}

/** 내 예산을 바꿉니다. */
export function updateBudget(tripId: number, body: UpdateBudgetRequest) {
  return request<UpdateBudgetResponse>(`/trips/${tripId}/budget`, {
    method: 'PATCH',
    body,
  });
}

/** 지출을 등록합니다. 결제자는 로그인한 사람입니다. */
export function createExpense(tripId: number, body: CreateExpenseRequest) {
  return request<CreateExpenseResponse>(`/trips/${tripId}/expenses`, {
    method: 'POST',
    body,
  });
}

/** 상대별 정산 목록을 조회합니다. */
export function getSettlements(tripId: number, signal?: AbortSignal) {
  return request<GetSettlementsResponse>(`/trips/${tripId}/settlements`, {
    signal,
  });
}

/** 상대 한 명과의 정산 완료 여부를 바꿉니다. 받는 사람만 할 수 있습니다. */
export function updateSettlement(
  tripId: number,
  memberId: number,
  body: UpdateSettlementRequest,
) {
  return request<null>(`/trips/${tripId}/settlements/${memberId}`, {
    method: 'PATCH',
    body,
  });
}
