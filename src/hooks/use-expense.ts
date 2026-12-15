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
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['expense', 'list', tripId] }),
  });
}

export function useCreateExpense(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateExpenseRequest) => createExpense(tripId, body),
    // 지출이 늘면 목록과 정산이 모두 달라집니다. 응답이 유실된 경우를 위해 실패해도 다시 불러옵니다.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['expense'] }),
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
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['expense', 'settlements', tripId],
      }),
  });
}
