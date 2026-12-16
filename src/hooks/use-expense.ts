import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createExpense,
  getExpenseMembers,
  getExpenses,
  getSettlements,
  updateBudget,
  updateSettlement,
} from '@/api/expense';
import type { CreateExpenseRequest } from '@/types/expense';

export function useExpenses(tripId: number) {
  return useQuery({
    queryKey: ['expense', 'list', tripId],
    queryFn: ({ signal }) => getExpenses(tripId, signal),
    enabled: Number.isInteger(tripId),
  });
}

export function useExpenseMembers(tripId: number) {
  return useQuery({
    queryKey: ['expense', 'members', tripId],
    queryFn: ({ signal }) => getExpenseMembers(tripId, signal),
    enabled: Number.isInteger(tripId),
  });
}

export function useSettlements(tripId: number) {
  return useQuery({
    queryKey: ['expense', 'settlements', tripId],
    queryFn: ({ signal }) => getSettlements(tripId, signal),
    enabled: Number.isInteger(tripId),
  });
}

export function useUpdateBudget(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (perPersonBudget: number) =>
      updateBudget(tripId, { per_person_budget: perPersonBudget }),
    // 응답이 유실돼도 서버 예산을 다시 불러옵니다. 실패 안내는 기다리지 않습니다.
    onSettled: (_data, error) => {
      const refetch = queryClient.invalidateQueries({
        queryKey: ['expense', 'list', tripId],
      });
      return error ? undefined : refetch;
    },
  });
}

export function useCreateExpense(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateExpenseRequest) => createExpense(tripId, body),
    // 지출이 늘면 목록과 정산이 모두 달라집니다. 응답이 유실된 경우를 위해 실패해도 다시 불러옵니다.
    onSettled: (_data, error) => {
      const refetch = queryClient.invalidateQueries({ queryKey: ['expense'] });
      // 실패 안내가 재조회 응답을 기다리지 않도록 성공일 때만 기다립니다.
      return error ? undefined : refetch;
    },
  });
}

export function useUpdateSettlement(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      settlementId,
      isDone,
    }: {
      settlementId: number;
      isDone: boolean;
    }) => updateSettlement(tripId, settlementId, { is_done: isDone }),
    // 응답이 유실돼도 서버 상태를 다시 불러옵니다. 실패 안내는 기다리지 않습니다.
    onSettled: (_data, error) => {
      const refetch = queryClient.invalidateQueries({
        queryKey: ['expense', 'settlements', tripId],
      });
      return error ? undefined : refetch;
    },
  });
}
