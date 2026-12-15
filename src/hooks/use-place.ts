import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getRegions } from '@/api/place';
import { MOCK_PLACES } from '@/api/place.mock';
import type { Place } from '@/types/place';

const PLACES_QUERY_KEY = ['place', 'list'];

export function useRegions() {
  return useQuery({
    queryKey: ['place', 'regions'],
    queryFn: ({ signal }) => getRegions(signal),
    // 지역 목록은 거의 바뀌지 않으므로 다시 받지 않습니다.
    staleTime: Infinity,
  });
}

/**
 * 일정 추가 목록과 장소 상세가 함께 보는 장소 상태입니다.
 * API 가 없는 동안은 쿼리 캐시가 서버 역할을 해서, 바꾼 값이 두 화면에 같이 보입니다.
 * API 가 생기면 queryFn 은 조회 함수로, 아래 변경 함수들은 useMutation 으로 바꿉니다.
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
    addDay(placeId: number, day: number) {
      updatePlace(placeId, place =>
        place.days.includes(day)
          ? place
          : { ...place, days: [...place.days, day].sort((a, b) => a - b) },
      );
    },
    removeDay(placeId: number, day: number) {
      updatePlace(placeId, place => ({
        ...place,
        days: place.days.filter(item => item !== day),
      }));
    },
    toggleBookmark(placeId: number) {
      updatePlace(placeId, place => ({
        ...place,
        is_bookmarked: !place.is_bookmarked,
      }));
    },
  };
}
