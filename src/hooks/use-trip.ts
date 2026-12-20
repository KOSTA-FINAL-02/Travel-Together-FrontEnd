import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createTrip, getTrip, getTrips, updateTrip } from '@/api/trip';
import { useAuthStore } from '@/stores/auth-store';
import type { UpdateTripRequest } from '@/types/trip';

const TRIP_LIST_KEY = ['trip', 'list'];

/** 내 여행 목록. 로그인한 사람만 조회합니다. */
export function useTrips() {
  return useQuery({
    queryKey: TRIP_LIST_KEY,
    queryFn: ({ signal }) => getTrips(signal),
  });
}

export function useCreateTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTrip,
    // 요청을 보낸 시점의 회원을 기억해 둡니다.
    onMutate: () => ({ memberId: useAuthStore.getState().memberId }),
    onSuccess: (trip, _variables, context) => {
      // 응답을 기다리는 사이 로그아웃하거나 다른 계정으로 로그인했다면
      // 이전 계정의 데이터를 캐시에 넣지 않습니다.
      if (context?.memberId !== useAuthStore.getState().memberId) return;
      queryClient.setQueryData(['trip', String(trip.trip_id)], trip);
      void queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY });
    },
  });
}

export function useTrip(tripId: string) {
  return useQuery({
    queryKey: ['trip', tripId],
    queryFn: ({ signal }) => getTrip(tripId, signal),
  });
}

export function useUpdateTrip(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpdateTripRequest) => updateTrip(tripId, body),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['trip', tripId] }),
        queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY }),
      ]),
  });
}
