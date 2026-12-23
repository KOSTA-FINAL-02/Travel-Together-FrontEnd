import { request } from '@/api/client';
import type {
  CreateTripRequest,
  CreateTripResponse,
  GetAvailableDatesResponse,
  GetInviteTripResponse,
  GetTripResponse,
  GetTripsResponse,
  JoinTripRequest,
  JoinTripResponse,
  UpdateAvailableDatesRequest,
  UpdateChatNotificationRequest,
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

/** 초대 코드로 참여 전에 여행을 미리 봅니다. */
export function getInviteTrip(inviteCode: string, signal?: AbortSignal) {
  return request<GetInviteTripResponse>(
    `/trips/invitations/${encodeURIComponent(inviteCode)}`,
    { signal },
  );
}

/** 초대 코드로 여행에 참여합니다. 참여한 여행의 id 를 돌려줍니다. */
export function joinTrip(body: JoinTripRequest) {
  return request<JoinTripResponse>('/trips/join', { method: 'POST', body });
}

/** 여행에서 나갑니다. 방장은 나갈 수 없습니다. */
export function leaveTrip(tripId: string) {
  return request<null>(`/trips/${tripId}/members/me`, { method: 'DELETE' });
}

/** 방장이 여행을 삭제합니다. 코스·지출·채팅 등 여행의 기록이 함께 지워집니다. */
export function deleteTrip(tripId: string) {
  return request<null>(`/trips/${tripId}`, { method: 'DELETE' });
}

/** 방장이 구성원을 내보냅니다. */
export function kickTripMember(tripId: string, memberId: number) {
  return request<null>(`/trips/${tripId}/members/${memberId}`, {
    method: 'DELETE',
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

/** 이 여행방의 내 채팅 알림을 켜거나 끕니다. */
export function updateChatNotification(
  tripId: string,
  body: UpdateChatNotificationRequest,
) {
  return request<null>(`/trips/${tripId}/chat-notification`, {
    method: 'PATCH',
    body,
  });
}
