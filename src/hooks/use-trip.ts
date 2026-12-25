import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { useFocusEffect, usePathname } from 'expo-router';
import { useCallback, useEffect } from 'react';
import { Alert } from 'react-native';

import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { refreshCourses } from '@/hooks/use-course';
import {
  createTrip,
  deleteTrip,
  getAvailableDates,
  getInviteTrip,
  getTrip,
  getTrips,
  joinTrip,
  kickTripMember,
  leaveTrip,
  updateAvailableDates,
  updateChatNotification,
  updateTrip,
  updateTripRegion,
} from '@/api/trip';
import { clearAssistantCache } from '@/hooks/use-assistant';
import { clearExpenseCache, getExpenseQueryKeys } from '@/hooks/use-expense';
import { useAuthStore } from '@/stores/auth-store';
import type {
  GetAvailableDatesResponse,
  GetTripResponse,
  UpdateAvailableDatesRequest,
  UpdateChatNotificationRequest,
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

/*
 * 여행 정보는 서버가 바뀌었다고 알려 주지 않습니다. 그래서 다른 구성원이 이름·날짜를 바꿔도
 * 이 기기는 스스로 다시 받기 전까지 옛 값을 보여 줍니다. 전역 staleTime(60초)은 "다시 받아도 되는 상태"일 뿐이고,
 * 하단 탭과 여행방 탭은 한 번 열리면 닫히지 않아 "화면이 새로 열릴 때 다시 받기"도 일어나지 않습니다.
 * 아래 훅들은 화면이 다시 보일 때마다 신선도와 관계없이 다시 받습니다(방금 다른 구성원이 바꿨을 수 있음).
 * 받는 중인 조회가 있으면 취소하고 새로 받습니다. 그 조회는 다른 구성원이 바꾸기 전에 보냈을 수 있기 때문입니다.
 * (TanStack 은 받아 둔 데이터가 없을 때(첫 조회)는 취소하지 않고 그 조회를 씁니다. 그 조회는 이 화면이 열리며 시작한 것입니다)
 */

/** 이 화면이 보일 때마다 내 여행 목록을 다시 받습니다. (홈 여행 카드·여행 탭·마이페이지) */
export function useRefreshTripsOnFocus() {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      void queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY });
    }, [queryClient]),
  );
}

/** 이 여행의 정보와 구성원 가능한 날짜를 다시 받습니다. */
function refreshTrip(queryClient: QueryClient, tripId: string) {
  // ['trip', tripId] 로 시작하는 쿼리(여행 정보, 가능한 날짜)를 함께 다시 받습니다. 보고 있는 화면의 쿼리만 다시 요청됩니다.
  return queryClient.invalidateQueries({ queryKey: ['trip', tripId] });
}

/** 이 화면이 보일 때마다 이 여행의 정보(이름·날짜·구성원)와 가능한 날짜를 다시 받습니다. (날짜 화면) */
export function useRefreshTripOnFocus(tripId: string) {
  const queryClient = useQueryClient();

  useFocusEffect(
    useCallback(() => {
      void refreshTrip(queryClient, tripId);
    }, [queryClient, tripId]),
  );
}

/**
 * 여행방이 열려 있는 동안 보이는 화면이 바뀔 때마다(여행방 탭 이동, 날짜·장소 상세 등에서 돌아옴)
 * 이 여행의 정보를 다시 받습니다. 여행방 레이아웃에서 부릅니다.
 * 여행방 탭은 직접 만든 탭(expo-router/ui)이라 탭마다의 포커스 대신 지금 화면 주소가 바뀌는 것으로 알아챕니다.
 * 상단 여행 이름은 모든 탭에 보이므로 탭 화면마다 두지 않고 여기서 한 번에 맞춥니다.
 */
export function useRefreshTripOnScreenChange(tripId: string) {
  const queryClient = useQueryClient();
  const pathname = usePathname();

  // pathname 은 값을 쓰지 않고 "화면이 바뀌었다"는 계기로만 의존값에 둡니다.
  useEffect(() => {
    void refreshTrip(queryClient, tripId);
  }, [pathname, queryClient, tripId]);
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

/** 초대받은 여행 미리보기. 로그인하지 않아도 조회합니다. */
export function useInviteTrip(inviteCode: string) {
  return useQuery({
    queryKey: ['trip', 'invitation', inviteCode],
    queryFn: ({ signal }) => getInviteTrip(inviteCode, signal),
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
 * 방장이 여행 지역을 정합니다. 이미 정해져 있으면 바꾸지 않습니다(updateTripRegion).
 * 성공하면 정해진 지역을 이 여행 캐시에 바로 넣습니다. 지역 창이 다시 받기를 기다리지 않고 닫히고,
 * 다시 받기에 실패해도 일정 추가 화면이 정한 지역으로 장소를 찾습니다.
 * 실패하면 서버에는 저장됐는데 응답만 잃은 것일 수 있어, 여행 정보를 다시 받아 맞춥니다.
 */
export function useSetTripRegion(tripId: string) {
  const queryClient = useQueryClient();
  const queryKey = ['trip', tripId];

  return useMutation({
    // 오프라인이어도 대기하지 않고 실패로 끝냅니다. 대기하면 요청의 시간 제한도 시작되지 않습니다.
    networkMode: 'always',
    mutationFn: (regionId: number) => updateTripRegion(tripId, regionId),
    onSuccess: (trip, regionId) => {
      queryClient.setQueryData<GetTripResponse>(
        queryKey,
        current =>
          current && {
            ...current,
            region_id: trip.region_id,
            region_name: trip.region_name,
          },
        // 지역만 바꿨으므로 받은 시각은 그대로 둡니다. (날짜 화면이 이 시각으로 옛 값인지 판단합니다)
        { updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt },
      );
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY });
      // 지역이 정해지면 고르는 창이 닫히므로, 다른 지역으로 정해져 있었다는 안내는 여기서 띄웁니다.
      if (trip.region_id !== regionId) {
        Alert.alert(
          '이미 지역이 정해져 있어요',
          `'${trip.region_name}' 지역으로 정해져 있어요.`,
        );
      }
    },
    onError: () => {
      void queryClient.invalidateQueries({ queryKey });
      void queryClient.invalidateQueries({ queryKey: TRIP_LIST_KEY });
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
 * 이 여행을 더 볼 수 없다는 조회 응답인지 확인합니다. 다시 요청해도 결과가 같습니다.
 * (구성원이 아님 40300 = 나갔거나 강퇴됨, 여행이 없음 40403 = 삭제됨)
 * 조회 응답에만 씁니다. 수정 요청의 40300 은 "방장이 아님"일 수도 있습니다.
 */
export function isTripAccessRefused(error: unknown) {
  return (
    isTripNotFound(error) ||
    (error instanceof ApiError && error.code === ErrorCode.FORBIDDEN)
  );
}

function getDeleteTripKey(tripId: string) {
  return ['trip', tripId, 'delete'];
}

/** 이 기기에서 이 여행을 삭제하는 중이거나 삭제했는지 확인합니다. */
export function isTripDeletedByMe(queryClient: QueryClient, tripId: string) {
  return queryClient
    .getMutationCache()
    .findAll({ mutationKey: getDeleteTripKey(tripId) })
    .some(({ state }) => state.status !== 'error');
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
    mutationKey: getDeleteTripKey(tripId),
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
 * 나갔거나 삭제·접근 거절된 여행의 정보(상세·가능한 날짜·비서 대화·지출·정산)를 캐시에서 지웁니다.
 * 열려 있는 화면의 캐시를 지우면 다시 받으려다 실패하므로, 보는 화면이 있으면 모두 닫힌 뒤에 지웁니다.
 */
function clearTripCacheWhenClosed(queryClient: QueryClient, tripId: string) {
  const queryCache = queryClient.getQueryCache();
  const numericTripId = Number(tripId);
  const isOpen = () => {
    const isTripOpen = queryCache
      .findAll({ queryKey: ['trip', tripId] })
      .some(query => query.getObserversCount() > 0);
    if (isTripOpen) return true;
    if (!Number.isInteger(numericTripId)) return false;
    return getExpenseQueryKeys(numericTripId).some(queryKey =>
      queryCache
        .findAll({ queryKey })
        .some(query => query.getObserversCount() > 0),
    );
  };
  const clear = () => {
    queryClient.removeQueries({ queryKey: ['trip', tripId] });
    clearAssistantCache(queryClient, numericTripId);
    clearExpenseCache(queryClient, numericTripId);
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

  return useCallback(() => {
    clearTripCacheWhenClosed(queryClient, tripId);
  }, [queryClient, tripId]);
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
  const memberId = useAuthStore(state => state.memberId);

  return useMutation({
    mutationFn: (body: UpdateAvailableDatesRequest) =>
      updateAvailableDates(tripId, body),
    // 보낸 시각. 이보다 나중에 받은 조회는 이 저장 뒤의 서버 값일 수 있어 아래에서 덮어쓰지 않습니다.
    onMutate: () => ({ sentAt: Date.now() }),
    onSuccess: (_, body, { sentAt }) => {
      const queryKey = ['trip', tripId, 'available-dates'];
      // 저장이 성공하면 서버의 내 날짜는 보낸 날짜입니다(통째로 바꿈, 응답 본문 없음).
      // 다시 받기가 실패하거나 오프라인으로 멈춰도 화면과 날짜 후보가 저장한 값을 쓰도록 내 항목을 먼저 바꿉니다.
      // - 보내기 전에 받은 캐시만 바꿉니다. 보낸 뒤에 받은 조회(로그아웃 뒤 새로 받은 것 등)는 이 저장보다
      //   새 값일 수 있어 그대로 두고, 이어지는 다시 받기에 맡깁니다.
      // - 받은 시각은 그대로 둡니다. 바꾼 것은 내 항목뿐이라 다른 구성원의 날짜는 여전히 그때 받은 값이고,
      //   날짜 화면은 이 시각과 마지막 실패 시각을 비교해 "옛 값일 수 있음"을 판단합니다.
      //   (setQueryData 는 조회 오류 상태를 지우므로 isError 로는 판단하지 않습니다)
      const cached = queryClient.getQueryState(queryKey);
      if (cached !== undefined && cached.dataUpdatedAt <= sentAt) {
        queryClient.setQueryData<GetAvailableDatesResponse>(
          queryKey,
          current =>
            current?.map(member =>
              member.member_id === memberId
                ? { ...member, dates: [...body.dates].sort() }
                : member,
            ),
          { updatedAt: cached.dataUpdatedAt },
        );
      }
      // 다른 구성원의 날짜를 위해 다시 받습니다. (실패하면 마지막 실패 시각이 남아 "옛 값일 수 있음"이 유지됩니다)
      return queryClient.invalidateQueries({ queryKey });
    },
    // 실패하면 서버 상태를 다시 받아 맞춥니다. 기다리지 않아 실패 안내는 바로 보입니다.
    // 그사이 나갔거나 강퇴됐으면(40300) 다시 받는 조회도 거절되어, 날짜 화면이 옛 날짜 대신 이를 안내합니다.
    onError: () => {
      void refreshTrip(queryClient, tripId);
    },
  });
}

/** 이 여행방의 내 채팅 알림 켜기·끄기. 현재 값을 조회하는 API 가 없어 아직 화면에서 쓰지 않습니다. */
export function useUpdateChatNotification(tripId: string) {
  return useMutation({
    mutationFn: (body: UpdateChatNotificationRequest) =>
      updateChatNotification(tripId, body),
  });
}
