import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { getPlace, getPlaces, getRegions, getTripPlaces } from '@/api/place';
import { MOCK_PLACES } from '@/api/place.mock';
import { useAuthStore } from '@/stores/auth-store';
import type {
  GetPlacesParams,
  GetTripPlacesParams,
  Place,
} from '@/types/place';

const PLACES_QUERY_KEY = ['place', 'list'];

/** 검색어·카테고리로 장소를 찾습니다. 둘 다 비어 있으면 조회하지 않습니다. */
export function useSearchPlaces({ keyword, categoryId }: GetPlacesParams) {
  // 장소 조회는 로그인이 필요하므로, 로그아웃되면 다시 조회하지 않습니다.
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  return useQuery({
    queryKey: ['place', 'search', keyword, categoryId],
    queryFn: ({ signal }) => getPlaces({ keyword, categoryId }, signal),
    enabled: isLoggedIn && (keyword !== '' || categoryId !== null),
  });
}

/** 여행 안에서 장소를 찾습니다(일정 추가 화면). 검색어·카테고리는 서버가 거릅니다. */
export function useTripPlaces(
  tripId: number,
  { keyword, categoryId }: GetTripPlacesParams,
) {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  return useQuery({
    queryKey: ['place', 'trip', tripId, keyword, categoryId],
    queryFn: ({ signal }) =>
      getTripPlaces(tripId, { keyword, categoryId }, signal),
    enabled: isLoggedIn && Number.isInteger(tripId),
    // 검색어를 바꿔 다시 받는 동안 이전 목록을 그대로 보여 줍니다.
    placeholderData: keepPreviousData,
  });
}

/** 장소 상세. 소개·운영 시간 같은 실시간 정보는 서버가 TourAPI 에서 받아 place_detail 로 줍니다. */
export function usePlaceDetail(placeId: number) {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  return useQuery({
    queryKey: ['place', 'detail', placeId],
    queryFn: ({ signal }) => getPlace(placeId, signal),
    enabled: isLoggedIn && Number.isInteger(placeId),
    // 서버가 하루 동안 같은 값을 쓰므로 자주 다시 받지 않습니다.
    staleTime: 5 * 60 * 1000,
  });
}

export function useRegions() {
  return useQuery({
    queryKey: ['place', 'regions'],
    queryFn: ({ signal }) => getRegions(signal),
    // 지역 목록은 거의 바뀌지 않으므로 다시 받지 않습니다.
    staleTime: Infinity,
  });
}

/**
 * 코스 화면(북마크)·일정 추가 목록·장소 상세가 함께 보는 장소 상태입니다.
 * API 가 없는 동안은 쿼리 캐시가 서버 역할을 해서, 바꾼 값이 화면들에 같이 보입니다.
 * API 가 생기면 queryFn 은 조회 함수로, 아래 변경 함수(북마크)는 useMutation 으로 바꿉니다.
 * 장소가 담긴 일차는 여행마다 다르므로 여기 두지 않고 코스 데이터로 계산합니다(getCourseDays).
 */
export function usePlaces() {
  const queryClient = useQueryClient();
  const { data: places } = useQuery({
    queryKey: PLACES_QUERY_KEY,
    // 다시 조회해도 바꾼 값이 임시 값으로 되돌아가지 않게 캐시를 먼저 돌려줍니다.
    queryFn: () =>
      queryClient.getQueryData<Place[]>(PLACES_QUERY_KEY) ?? MOCK_PLACES,
    initialData: MOCK_PLACES,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  function updatePlace(placeId: number, update: (place: Place) => Place) {
    queryClient.setQueryData<Place[]>(PLACES_QUERY_KEY, current =>
      (current ?? MOCK_PLACES).map(place =>
        place.place_id === placeId ? update(place) : place,
      ),
    );
  }

  return {
    places,
    toggleBookmark(placeId: number) {
      updatePlace(placeId, place => ({
        ...place,
        is_bookmarked: !place.is_bookmarked,
      }));
    },
  };
}
