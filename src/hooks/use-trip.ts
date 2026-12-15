import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { createTrip, getTrip, updateTrip } from '@/api/trip';
import type { UpdateTripRequest } from '@/types/trip';

export function useCreateTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTrip,
    onSuccess: trip => {
      queryClient.setQueryData(['trip', String(trip.trip_id)], trip);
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
      queryClient.invalidateQueries({ queryKey: ['trip', tripId] }),
  });
}
