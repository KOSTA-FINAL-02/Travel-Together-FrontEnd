import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { refreshCourses } from '@/hooks/use-course';
import {
  createTrip,
  deleteTrip,
  getAvailableDates,
  getTrip,
  getTrips,
  joinTrip,
  kickTripMember,
  leaveTrip,
  updateAvailableDates,
  updateTrip,
} from '@/api/trip';
import { clearAssistantCache } from '@/hooks/use-assistant';
import type {
  UpdateAvailableDatesRequest,
  UpdateTripRequest,
} from '@/types/trip';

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

/** 초대 코드로 여행에 참여합니다. 성공하면 내 여행 목록을 다시 받습니다. */
export function useJoinTrip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: joinTrip,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY }),
  });
}

export function useTrip(tripId: string) {
  return useQuery({
    queryKey: ['trip', tripId],
    queryFn: ({ signal }) => getTrip(tripId, signal),
  });
}

/**
 * 지금도 이 여행의 구성원인지 화면에 들어올 때마다 다시 확인합니다.
 * isFetchedAfterMount 가 되기 전의 캐시 값은 믿지 않습니다.
 */
export function useTripAccess(tripId: string) {
  return useQuery({
    queryKey: ['trip', tripId],
    queryFn: ({ signal }) => getTrip(tripId, signal),
    refetchOnMount: 'always',
  });
}

export function useUpdateTrip(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpdateTripRequest) => updateTrip(tripId, body),
    onSuccess: (_, body) => {
      // 날짜를 바꾸면 서버가 일차 날짜도 바꾸므로 코스(일차 칩의 날짜)도 다시 받습니다.
      // 저장 완료와는 상관없는 다른 화면 맞추기라 기다리지 않습니다(이름만 바꿀 때는 받지 않음).
      // 다른 멤버 화면은 실시간 메시지로, 이 기기의 코스 탭은 다시 들어갈 때도 다시 받아 맞춰집니다.
      if (body.start_date !== undefined || body.end_date !== undefined) {
        void refreshCourses(queryClient, Number(tripId));
      }
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ['trip', tripId] }),
        queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY }),
      ]);
    },
  });
}

/**
 * 여행에서 나갑니다. 성공하면 내 여행 목록을 다시 받습니다.
 * 이미 구성원이 아니라는 응답(40404)은 나가기가 끝난 상태이므로 성공으로 봅니다.
 * (서버는 반영했는데 응답을 잃어 다시 누른 경우가 여기에 해당합니다)
 * 실패하면 서버에서 실제로 나갔는지 알 수 없으므로, 목록과 이 여행 정보를 다시 받아 맞춥니다.
 */
export function useLeaveTrip(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await leaveTrip(tripId);
      } catch (error) {
        const isAlreadyLeft =
          error instanceof ApiError &&
          error.code === ErrorCode.TRIP_MEMBER_NOT_FOUND;
        if (!isAlreadyLeft) throw error;
      }
    },
    // 화면을 닫아도 실행되도록, 캐시 정리는 호출하는 쪽이 아니라 여기서 겁니다.
    onSuccess: () => {
      clearTripCacheWhenClosed(queryClient, tripId);
      return queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY });
    },
    onError: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY }),
        queryClient.invalidateQueries({ queryKey: ['trip', tripId] }),
      ]),
  });
}

/** 여행이 없다는 응답(40403)인지 확인합니다. */
export function isTripNotFound(error: unknown) {
  return error instanceof ApiError && error.code === ErrorCode.TRIP_NOT_FOUND;
}

/**
 * 방장이 여행을 삭제합니다. 성공하면 내 여행 목록을 다시 받습니다.
 * 여행이 없다는 응답(40403)은 이미 삭제된 상태이므로 성공으로 봅니다.
 * 그 밖의 실패는 서버는 삭제했는데 응답을 잃은 것일 수 있어 한 번 조회해 보고, 없으면 성공으로 봅니다.
 * 확인까지 실패하면 결과를 알 수 없으므로, 목록과 이 여행 정보를 다시 받아 맞춥니다.
 */
export function useDeleteTrip(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await deleteTrip(tripId);
      } catch (error) {
        if (isTripNotFound(error)) return;
        const isDeleted = await getTrip(tripId).then(
          () => false,
          isTripNotFound,
        );
        if (!isDeleted) throw error;
      }
    },
    // 화면을 닫아도 실행되도록, 캐시 정리는 호출하는 쪽이 아니라 여기서 겁니다.
    onSuccess: () => {
      clearTripCacheWhenClosed(queryClient, tripId);
      return queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY });
    },
    onError: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY }),
        queryClient.invalidateQueries({ queryKey: ['trip', tripId] }),
      ]),
  });
}

/**
 * 나갔거나 삭제한 여행의 정보(상세·가능한 날짜·비서 대화)를 캐시에서 지웁니다.
 * 열려 있는 화면의 캐시를 지우면 다시 받으려다 실패하므로, 보는 화면이 있으면 모두 닫힌 뒤에 지웁니다.
 */
function clearTripCacheWhenClosed(queryClient: QueryClient, tripId: string) {
  const queryCache = queryClient.getQueryCache();
  const isOpen = () =>
    queryCache
      .findAll({ queryKey: ['trip', tripId] })
      .some(query => query.getObserversCount() > 0);
  const clear = () => {
    queryClient.removeQueries({ queryKey: ['trip', tripId] });
    clearAssistantCache(queryClient, Number(tripId));
    void queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY });
  };

  if (!isOpen()) {
    clear();
    return;
  }
  let isCleared = false;
  const unsubscribe = queryCache.subscribe(event => {
    if (event.type !== 'observerRemoved') return;
    // 화면이 바뀌며 잠깐 비는 경우를 거르려고, 한 박자 뒤에 다시 확인합니다.
    setTimeout(() => {
      if (isCleared || isOpen()) return;
      isCleared = true;
      unsubscribe();
      clear();
    }, 0);
  });
}

export function useClearTripCache(tripId: string) {
  const queryClient = useQueryClient();

  return function clearTripCache() {
    clearTripCacheWhenClosed(queryClient, tripId);
  };
}

/** 방장이 구성원을 내보냅니다. 성공하면 여행 정보를 다시 받습니다. */
export function useKickTripMember(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (memberId: number) => kickTripMember(tripId, memberId),
    // 이미 나간 사람이어도(40404) 목록이 옛 값이므로 성공·실패 모두 다시 받습니다.
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['trip', tripId] }),
        queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY }),
      ]),
  });
}

/** 여행 구성원 전원의 가능한 날짜 */
export function useAvailableDates(tripId: string) {
  return useQuery({
    queryKey: ['trip', tripId, 'available-dates'],
    queryFn: ({ signal }) => getAvailableDates(tripId, signal),
  });
}

export function useUpdateAvailableDates(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: UpdateAvailableDatesRequest) =>
      updateAvailableDates(tripId, body),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['trip', tripId, 'available-dates'],
      }),
  });
}
