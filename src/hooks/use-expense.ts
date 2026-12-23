import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import {
  createExpense,
  getExpenseSummary,
  getExpenses,
  getSettlements,
  updateBudget,
  updateSettlement,
} from '@/api/expense';
import { refreshCourses } from '@/hooks/use-course';
import { useAuthStore } from '@/stores/auth-store';
import type { CreateExpenseRequest } from '@/types/expense';

/** 이 여행의 지출·요약·정산 쿼리 키 목록 */
export function getExpenseQueryKeys(tripId: number) {
  return [
    ['expense', 'list', tripId],
    ['expense', 'summary', tripId],
    ['expense', 'settlements', tripId],
  ] as const;
}

/** 이 여행의 지출·요약·정산 캐시를 지웁니다. (나가기·강퇴·삭제·접근 거절 시) */
export function clearExpenseCache(queryClient: QueryClient, tripId: number) {
  if (!Number.isInteger(tripId)) return;
  for (const queryKey of getExpenseQueryKeys(tripId)) {
    queryClient.removeQueries({ queryKey });
  }
}

/** 이 여행의 지출·요약·정산을 다시 받습니다. */
function invalidateExpense(queryClient: QueryClient, tripId: number) {
  return Promise.all(
    getExpenseQueryKeys(tripId).map(queryKey =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  );
}

export function useExpenses(tripId: number) {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);

  return useQuery({
    queryKey: ['expense', 'list', tripId],
    queryFn: ({ signal }) => getExpenses(tripId, signal),
    enabled: isLoggedIn && Number.isInteger(tripId) && tripId > 0,
  });
}

export function useExpenseSummary(tripId: number) {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);

  return useQuery({
    queryKey: ['expense', 'summary', tripId],
    queryFn: ({ signal }) => getExpenseSummary(tripId, signal),
    enabled: isLoggedIn && Number.isInteger(tripId) && tripId > 0,
  });
}

export function useSettlements(tripId: number) {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);

  return useQuery({
    queryKey: ['expense', 'settlements', tripId],
    queryFn: ({ signal }) => getSettlements(tripId, signal),
    enabled: isLoggedIn && Number.isInteger(tripId) && tripId > 0,
    // 완료는 상대와의 내역 전체에 적용되므로, 옛 금액을 보고 누르지 않게 들어올 때마다 다시 받습니다.
    refetchOnMount: 'always',
  });
}

/**
 * 이 화면이 보일 때마다 지출 정보와 현재 여행의 일정을 다시 받습니다.
 * 여행방 탭은 닫히지 않아, 다른 구성원이 등록·정산하거나 여행 날짜를 바꾼 내용이 저절로 들어오지 않습니다.
 */
export function useRefreshExpenseOnFocus(tripId: number) {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      void invalidateExpense(queryClient, tripId);
      if (Number.isInteger(tripId) && tripId > 0) {
        void refreshCourses(queryClient, tripId);
      }
    }, [queryClient, tripId]),
  );
}

/**
 * 지출·요약·정산은 서로 맞물려 있어 함께 다시 받습니다. 응답이 유실된 경우를 위해 실패해도 다시 받되,
 * 실패 안내가 재조회 응답을 기다리지 않도록 성공일 때만 기다립니다.
 */
function refreshExpense(
  queryClient: QueryClient,
  tripId: number,
  error: Error | null,
) {
  const refetch = invalidateExpense(queryClient, tripId);
  return error ? undefined : refetch;
}

export function useUpdateBudget(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (budget: number) => updateBudget(tripId, { budget }),
    onSettled: (_data, error) => refreshExpense(queryClient, tripId, error),
  });
}

export function useCreateExpense(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateExpenseRequest) => createExpense(tripId, body),
    onSettled: (_data, error) => refreshExpense(queryClient, tripId, error),
  });
}

export function useUpdateSettlement(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      memberId,
      completed,
    }: {
      memberId: number;
      completed: boolean;
    }) => updateSettlement(tripId, memberId, { completed }),
    onSettled: (_data, error) => refreshExpense(queryClient, tripId, error),
  });
}
