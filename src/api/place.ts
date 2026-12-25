import { request } from '@/api/client';
import type {
  CreateBookmarkRequest,
  CreateReviewRequest,
  GetBookmarksResponse,
  GetMyReviewsResponse,
  GetPlaceResponse,
  GetPlacesParams,
  GetPlacesResponse,
  GetReviewChipsResponse,
  GetReviewsResponse,
  GetTripPlacesParams,
  GetTripPlacesResponse,
  GetRegionsResponse,
  Review,
  UpdateReviewRequest,
} from '@/types/place';

/** 서버의 기본 한 번에 받는 수는 1개라, 항상 개수를 함께 보냅니다. */
export const SEARCH_PLACE_COUNT = 20;

/** 일정 추가 화면이 한 번에 받는 장소 수 */
export const TRIP_PLACE_COUNT = 50;

/** 내가 쓴 리뷰 전체 */
export function getMyReviews(signal?: AbortSignal) {
  return request<GetMyReviewsResponse>('/reviews/me', { signal });
}

/** 장소의 리뷰를 최근 것부터 받습니다. */
export function getReviews(placeId: number, signal?: AbortSignal) {
  return request<GetReviewsResponse>(`/places/${placeId}/reviews`, { signal });
}

/** 카테고리에서 고를 수 있는 리뷰 칩 */
export function getReviewChips(categoryId: number, signal?: AbortSignal) {
  return request<GetReviewChipsResponse>(
    `/categories/${categoryId}/review-chips`,
    { signal },
  );
}

/** 만들어진 리뷰 id 를 돌려줍니다. */
export function createReview(placeId: number, body: CreateReviewRequest) {
  return request<number>(`/places/${placeId}/reviews`, {
    method: 'POST',
    body,
  });
}

export function updateReview(
  placeId: number,
  reviewId: number,
  body: UpdateReviewRequest,
) {
  return request<Review>(`/places/${placeId}/reviews/${reviewId}`, {
    method: 'PUT',
    body,
  });
}

export function deleteReview(reviewId: number) {
  return request<null>(`/reviews/${reviewId}`, { method: 'DELETE' });
}

/** 큰 지역별 세부 지역 목록 전체를 한 번에 받습니다. */
export function getRegions(signal?: AbortSignal) {
  return request<GetRegionsResponse>('/regions', { signal });
}

/** 이름에 검색어가 들어가고 카테고리가 맞는 장소를 찾습니다. 둘 다 없으면 조건 없이 찾습니다. */
export function getPlaces(
  { keyword, categoryId }: GetPlacesParams,
  /** 0부터 세는 쪽 번호 */
  page: number,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({
    page: String(page),
    size: String(SEARCH_PLACE_COUNT),
  });
  if (keyword !== '') query.set('keyword', keyword);
  if (categoryId !== null) query.set('category_id', String(categoryId));
  return request<GetPlacesResponse>(`/places?${query.toString()}`, { signal });
}

/** 장소 하나의 기본 정보와 실시간 정보(place_detail)를 받습니다. */
export function getPlace(placeId: number, signal?: AbortSignal) {
  return request<GetPlaceResponse>(`/places/${placeId}`, { signal });
}

/** 여행 안에서 장소를 찾습니다. 이 여행의 북마크 여부(is_bookmarked)가 함께 옵니다. */
export function getTripPlaces(
  tripId: number,
  { keyword, categoryId, regionId }: GetTripPlacesParams,
  /** 0부터 세는 쪽 번호 */
  page: number,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({
    page: String(page),
    size: String(TRIP_PLACE_COUNT),
  });
  if (keyword !== '') query.set('keyword', keyword);
  if (categoryId !== null) query.set('category_id', String(categoryId));
  if (regionId !== null) query.set('region_id', String(regionId));
  return request<GetTripPlacesResponse>(
    `/places/trips/${tripId}?${query.toString()}`,
    { signal },
  );
}

/** 이 여행에서 북마크한 장소들을 최근에 한 것부터 받습니다. */
export function getBookmarks(tripId: number, signal?: AbortSignal) {
  return request<GetBookmarksResponse>(`/trips/${tripId}/bookmarks`, {
    signal,
  });
}

/** 이 여행에 장소를 북마크합니다. 만들어진 북마크 id 를 돌려줍니다. */
export function createBookmark(tripId: number, placeId: number) {
  const body: CreateBookmarkRequest = { place_id: placeId };
  return request<number>(`/trips/${tripId}/bookmarks`, {
    method: 'POST',
    body,
  });
}

/** 이 여행의 북마크를 해제합니다. */
export function deleteBookmark(tripId: number, placeId: number) {
  return request<null>(`/trips/${tripId}/bookmarks/${placeId}`, {
    method: 'DELETE',
  });
}
