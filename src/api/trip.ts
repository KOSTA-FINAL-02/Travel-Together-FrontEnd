import { request } from '@/api/client';
import { withTimeout } from '@/api/with-timeout';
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

export function updateTrip(
  tripId: string,
  body: UpdateTripRequest,
  signal?: AbortSignal,
) {
  return request<UpdateTripResponse>(`/trips/${tripId}`, {
    method: 'PATCH',
    body,
    signal,
  });
}

/**
 * 지역 저장의 대기 상한(확인 조회와 저장을 합친 시간).
 * 저장 중에는 지역 창을 닫을 수 없으므로 응답이 오지 않아도 갇히지 않게 합니다.
 * (안드로이드는 요청에 기본 상한이 없습니다)
 */
const REGION_SAVE_TIMEOUT_MS = 15_000;

/**
 * 여행 지역을 정하고, 정해진 지역이 담긴 여행을 돌려줍니다. 앱에서는 한 번 정하면 바꾸지 않습니다.
 * 서버는 바꾸기를 막지 않으므로, 먼저 조회해 이미 정해졌으면(방장의 다른 기기) 보내지 않고 그 지역을 돌려줍니다.
 * 두 기기가 거의 동시에 정해 둘 다 "안 정함"을 읽은 경우까지는 앱에서 막을 수 없습니다. (나중 것이 남음)
 * REGION_SAVE_TIMEOUT_MS 안에 끝나지 않으면 요청을 취소하고 ApiError(0)으로 실패합니다.
 */
export function updateTripRegion(tripId: string, regionId: number) {
  const controller = new AbortController();
  const { signal } = controller;

  async function save(): Promise<UpdateTripResponse> {
    const trip = await getTrip(tripId, signal);
    if (trip.region_id !== null) return trip;
    return updateTrip(tripId, { region_id: regionId }, signal);
  }

  return withTimeout(
    save(),
    REGION_SAVE_TIMEOUT_MS,
    '응답이 늦어 지역을 저장하지 못했어요.',
    () => controller.abort(),
  );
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
