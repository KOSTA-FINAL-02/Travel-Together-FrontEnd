import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { Alert } from 'react-native';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import {
  createBookmark,
  createReview,
  deleteBookmark,
  deleteReview,
  getBookmarks,
  getMyReviews,
  getPlace,
  getPlaces,
  getRegions,
  getReviewChips,
  getReviews,
  getTripPlaces,
  SEARCH_PLACE_COUNT,
  TRIP_PLACE_COUNT,
  updateReview,
} from '@/api/place';
import { MOCK_PLACES } from '@/api/place.mock';
import { useAuthStore } from '@/stores/auth-store';
import type {
  GetPlacesParams,
  CreateReviewRequest,
  GetTripPlacesParams,
  Place,
  UpdateReviewRequest,
} from '@/types/place';

const PLACES_QUERY_KEY = ['place', 'list'];

/** 검색어·카테고리로 장소를 한 쪽씩 찾습니다. 둘 다 비어 있으면 조회하지 않습니다. */
export function useSearchPlaces({ keyword, categoryId }: GetPlacesParams) {
  // 장소 목록은 로그인하지 않아도 조회할 수 있습니다.
  return useInfiniteQuery({
    queryKey: ['place', 'search', keyword, categoryId],
    queryFn: ({ pageParam, signal }) =>
      getPlaces({ keyword, categoryId }, pageParam, signal),
    initialPageParam: 0,
    // 서버가 다음 쪽이 있는지 알려 주지 않아, 꽉 채워 왔으면 더 있다고 봅니다.
    getNextPageParam: (lastPage, _, lastPageParam) =>
      lastPage.length === SEARCH_PLACE_COUNT ? lastPageParam + 1 : undefined,
    enabled: keyword !== '' || categoryId !== null,
  });
}

type TripPlacesFilter = Omit<GetTripPlacesParams, 'regionId'> & {
  /** 여행 지역. null 이면 모든 지역, 여행 정보를 아직 몰라 정할 수 없으면 undefined(조회하지 않음) */
  regionId: number | null | undefined;
};

/** 여행 안에서 장소를 찾습니다(일정 추가 화면). 검색어·카테고리·지역은 서버가 거릅니다. */
export function useTripPlaces(
  tripId: number,
  { keyword, categoryId, regionId }: TripPlacesFilter,
) {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  // 쿼리 키에서는 undefined 와 null 이 같은 값이 되므로, "모든 지역"을 글자로 구분합니다.
  const regionKey = regionId === null ? 'ALL' : regionId;
  return useInfiniteQuery({
    queryKey: ['place', 'trip', tripId, regionKey, keyword, categoryId],
    queryFn: ({ pageParam, signal }) =>
      getTripPlaces(
        tripId,
        { keyword, categoryId, regionId: regionId ?? null },
        pageParam,
        signal,
      ),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _, lastPageParam) =>
      lastPage.length === TRIP_PLACE_COUNT ? lastPageParam + 1 : undefined,
    select: data => data.pages.flat(),
    enabled: isLoggedIn && Number.isInteger(tripId) && regionId !== undefined,
    // 검색어를 바꿔 다시 받는 동안 이전 목록을 그대로 보여 줍니다.
    // 지역이 바뀌었으면(방장이 막 정함) 다른 지역 장소를 고를 수 있으므로 보여 주지 않습니다.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[3] === regionKey ? previousData : undefined,
  });
}

/** 내가 쓴 리뷰. 로그인한 사람만 조회합니다. */
export function useMyReviews() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  return useQuery({
    queryKey: ['place', 'review', 'me'],
    queryFn: ({ signal }) => getMyReviews(signal),
    enabled: isLoggedIn,
  });
}

const REVIEW_QUERY_KEY = ['place', 'review'];

/** 장소의 리뷰 목록 */
export function useReviews(placeId: number) {
  // 리뷰는 로그인하지 않아도 볼 수 있습니다. 쓰기는 로그인이 필요합니다.
  return useQuery({
    queryKey: ['place', 'review', 'list', placeId],
    queryFn: ({ signal }) => getReviews(placeId, signal),
    enabled: Number.isInteger(placeId),
  });
}

/** 카테고리의 리뷰 칩. 카테고리를 알기 전(undefined)에는 조회하지 않습니다. */
export function useReviewChips(categoryId: number | undefined) {
  return useQuery({
    queryKey: ['place', 'review-chips', categoryId],
    queryFn: ({ signal }) => getReviewChips(categoryId!, signal),
    enabled: categoryId !== undefined,
    // 칩 목록은 거의 바뀌지 않습니다.
    staleTime: Infinity,
  });
}

// 리뷰를 바꾸면 장소 상세의 목록과 마이페이지의 내 리뷰를 모두 다시 받습니다.

export function useCreateReview(placeId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: CreateReviewRequest) => createReview(placeId, body),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: REVIEW_QUERY_KEY }),
  });
}

export function useUpdateReview(placeId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      reviewId,
      body,
    }: {
      reviewId: number;
      body: UpdateReviewRequest;
    }) => updateReview(placeId, reviewId, body),
    // 이미 삭제된 리뷰(40408)였다면 목록이 옛 값이므로 성공·실패 모두 다시 받습니다.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: REVIEW_QUERY_KEY }),
  });
}

/** 리뷰가 없다는 응답(40408)은 이미 삭제된 상태이므로 성공으로 봅니다. */
export function useDeleteReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (reviewId: number) => {
      try {
        await deleteReview(reviewId);
      } catch (error) {
        const isAlreadyDeleted =
          error instanceof ApiError &&
          error.code === ErrorCode.REVIEW_NOT_FOUND;
        if (!isAlreadyDeleted) throw error;
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: REVIEW_QUERY_KEY }),
  });
}

/** 장소 상세. 소개·운영 시간 같은 실시간 정보는 서버가 TourAPI 에서 받아 place_detail 로 줍니다. */
export function usePlaceDetail(placeId: number) {
  return useQuery({
    queryKey: ['place', 'detail', placeId],
    queryFn: ({ signal }) => getPlace(placeId, signal),
    enabled: Number.isInteger(placeId),
    // 서버가 하루 동안 같은 값을 쓰므로 자주 다시 받지 않습니다.
    staleTime: 5 * 60 * 1000,
  });
}

/** 큰 지역별 세부 지역 목록. 여행 지역은 한 번 정하면 못 바꾸므로, 창을 열 때 옛 목록이면 다시 받습니다. */
export function useRegions() {
  return useQuery({
    queryKey: ['place', 'regions'],
    queryFn: ({ signal }) => getRegions(signal),
  });
}

/** 이 여행에서 북마크한 장소들(최근에 한 것부터). */
export function useBookmarks(tripId: number) {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  return useQuery({
    queryKey: ['place', 'bookmark', tripId],
    queryFn: ({ signal }) => getBookmarks(tripId, signal),
    enabled: isLoggedIn && Number.isInteger(tripId),
  });
}

/** 북마크를 켜거나 끌 장소. isBookmarked 는 지금 북마크한 상태인지입니다. */
type ToggleBookmarkVariables = {
  placeId: number;
  isBookmarked: boolean;
};

/**
 * 이 앱에서 북마크를 켜거나 끈 장소 id(장소 상세 등 다른 화면 포함). 다른 멤버의 변경과 가릴 때 씁니다.
 * 끝난 요청의 기록은 잠시 뒤 사라지므로, 계속 알아야 하면 화면이 받아 둡니다.
 */
export function useToggledBookmarkIds(tripId: number) {
  return useMutationState({
    filters: { mutationKey: ['place', 'bookmark', tripId, 'toggle'] },
    select: mutation =>
      (mutation.state.variables as ToggleBookmarkVariables | undefined)
        ?.placeId,
  });
}

/**
 * 장소의 북마크를 켜거나 끕니다. 지금 북마크한 상태면 해제하고, 아니면 북마크합니다.
 * 이미 북마크했거나 이미 해제된 경우(다른 멤버가 먼저 한 경우·두 번 눌림)는 원하는 상태가 된 것이라 성공으로 봅니다.
 * 끝나면 북마크 목록과 장소 목록의 북마크 표시를 서버 값으로 다시 받습니다.
 * 실패 안내는 화면이 사라져도 뜨도록 여기서 띄웁니다. 로그인 만료는 자동 로그아웃되므로 안내하지 않습니다.
 */
export function useToggleBookmark(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: ['place', 'bookmark', tripId, 'toggle'],
    mutationFn: ({ placeId, isBookmarked }: ToggleBookmarkVariables) =>
      isBookmarked
        ? deleteBookmark(tripId, placeId)
        : createBookmark(tripId, placeId),
    onError: error => {
      if (!(error instanceof ApiError)) {
        Alert.alert('북마크를 바꾸지 못했어요', '잠시 후 다시 시도해 주세요.');
        return;
      }
      const isAlreadyDone =
        error.code === ErrorCode.ALREADY_BOOKMARKED_PLACE ||
        error.code === ErrorCode.BOOKMARK_NOT_FOUND;
      if (isAlreadyDone || error.code === ErrorCode.UNAUTHORIZED) return;
      Alert.alert('북마크를 바꾸지 못했어요', '잠시 후 다시 시도해 주세요.');
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: ['place', 'bookmark', tripId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['place', 'trip', tripId],
      });
    },
  });
}

/**
 * 장소 상세가 서버 응답을 받기 전에 보여 주는 앱의 장소(목 데이터).
 * 목 코스의 장소는 서버에 없어 이 값을 씁니다.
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

  return { places };
}
