import { request } from '@/api/client';
import type {
  CreateTripRequest,
  CreateTripResponse,
  GetAvailableDatesResponse,
  GetTripResponse,
  GetTripsResponse,
  UpdateAvailableDatesRequest,
  UpdateTripRequest,
  UpdateTripResponse,
} from '@/types/trip';

export function createTrip(body: CreateTripRequest) {
  return request<CreateTripResponse>('/trips', { method: 'POST', body });
}

export function getTrips(signal?: AbortSignal) {
  return request<GetTripsResponse>('/trips', { signal });
}

export function getTrip(tripId: string, signal?: AbortSignal) {
  return request<GetTripResponse>(`/trips/${tripId}`, { signal });
}

export function updateTrip(tripId: string, body: UpdateTripRequest) {
  return request<UpdateTripResponse>(`/trips/${tripId}`, {
    method: 'PATCH',
    body,
  });
}

export function getAvailableDates(tripId: string, signal?: AbortSignal) {
  return request<GetAvailableDatesResponse>(
    `/trips/${tripId}/available-dates`,
    { signal },
  );
}

export function updateAvailableDates(
  tripId: string,
  body: UpdateAvailableDatesRequest,
) {
  return request<null>(`/trips/${tripId}/available-dates`, {
    method: 'PUT',
    body,
  });
}
