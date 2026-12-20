import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createTrip, getTrip, getTrips, updateTrip } from '@/api/trip';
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
    // 응답에는 id 만 있어 캐시에 넣을 정보가 없습니다. 목록만 다시 불러옵니다.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY }),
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
