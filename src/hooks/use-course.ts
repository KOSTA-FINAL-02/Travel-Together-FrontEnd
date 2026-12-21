import {
  type QueryClient,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { Alert } from 'react-native';
import { reorderItems } from 'react-native-reorderable-list';

import { ApiError } from '@/api/client';
import {
  addCoursePlaces,
  createCoursePlan,
  deleteCoursePlace,
  getCourses,
  moveCoursePlace,
} from '@/api/course';
import { ErrorCode } from '@/api/error-code';
import { MAX_PLACES_PER_ADD, MAX_PLACES_PER_DAY } from '@/constants/course';
import type {
  Course,
  CoursePlace,
  CourseSection,
  CreateCoursePlanRequest,
  GetCoursesResponse,
} from '@/types/course';

/** 화면에 보여 줄 구간 순서 */
export const COURSE_SECTIONS: CourseSection[] = ['MORNING', 'LUNCH', 'DINNER'];

/** 하루 안의 구간 순서. 서버 정렬(알파벳순)에 기대지 않고 여기서 정합니다. */
const SECTION_ORDER: Record<CourseSection, number> = {
  MORNING: 0,
  LUNCH: 1,
  DINNER: 2,
};

/**
 * 코스 쓰기(추가·삭제·옮기기)의 네트워크 모드.
 * 기본값('online')은 오프라인이면 요청을 보내지 않고 다시 연결될 때까지 멈춰 둡니다. 그러면 요청 대기 상한도
 * 시작되지 않아, 여행 전체의 코스 잠금과 삭제·옮기기 미리 보기가 다시 연결될 때까지 남습니다.
 * 'always' 는 바로 보내 연결 실패로 끝내므로 실패 안내·잠금 해제·미리 보기 취소가 그대로 동작합니다.
 * (오프라인 대기열은 두지 않습니다. 지금 폰은 연결 감지를 설정하지 않아 항상 온라인으로 보고, 웹에서만 차이가 납니다)
 */
const COURSE_WRITE_NETWORK_MODE = 'always';

function getCoursesQueryKey(tripId: number) {
  return ['course', tripId];
}

/**
 * 여행의 전체 일차 코스를 조회합니다.
 * 일차는 day 순, 장소는 아침 → 점심 → 저녁, 같은 구간 안에서는 position 순으로 정렬해 돌려줍니다.
 */
export function useCourses(tripId: number) {
  const queryClient = useQueryClient();
  const queryKey = getCoursesQueryKey(tripId);

  return useQuery({
    queryKey,
    queryFn: async ({ signal }) => {
      const fetched = await getCourses(tripId, signal);
      // 조회를 보낸 뒤 응답이 오기 전에 동작(추가·삭제·옮기기) 응답으로 더 새 일차를 받았을 수 있습니다.
      // 그 일차를 옛 조회 결과로 덮지 않게 일차마다 version 이 큰 쪽을 남깁니다.
      return mergeCourses(
        queryClient.getQueryData<GetCoursesResponse>(queryKey),
        fetched,
      );
    },
    // 주소의 tripId 가 숫자가 아니면(NaN) 요청하지 않습니다.
    enabled: Number.isInteger(tripId),
    // 캐시에는 서버 원본을 두고, 화면에는 정렬된 값을 줍니다.
    select: sortCourses,
  });
}

/**
 * 코스를 바꾸는 요청(추가·삭제·옮기기)의 이름표. 여행별로 나눕니다.
 * 뒤에 동작 이름을 붙여, 앞부분으로는 "무엇이든 바꾸는 중", 전체로는 "그 동작 중"을 확인합니다.
 */
function getCourseWriteMutationKey(tripId: number) {
  return ['course', 'write', tripId];
}

/**
 * 이 여행의 코스를 바꾸는 요청이 하나라도 진행 중이면 true 입니다.
 * 코스 화면, 일정 추가 화면, 장소 상세가 각자 요청을 보내므로 화면별 isPending 대신 이 값으로 막습니다.
 * 응답을 받기 전에 옛 목록을 보고 다음 동작을 보내지 않게 하고, 두 번 보내는 일도 막습니다.
 */
export function useIsUpdatingCourse(tripId: number) {
  return useIsMutating({ mutationKey: getCourseWriteMutationKey(tripId) }) > 0;
}

/** 이 여행에서 장소 추가 요청이 진행 중이면 true 입니다. ('담는 중…' 글자용) */
export function useIsAddingCoursePlaces(tripId: number) {
  return (
    useIsMutating({
      mutationKey: [...getCourseWriteMutationKey(tripId), 'add'],
    }) > 0
  );
}

/**
 * 코스 쓰기 실패 안내. 요청을 보낸 화면이 아니라 훅(useMutation)에서 띄웁니다.
 * mutate(변수, { onError }) 처럼 화면에서 넘긴 콜백은 화면이 사라지면 불리지 않아,
 * 요청 중 여행 화면을 떠나면 실패를 알 수 없기 때문입니다. 훅의 콜백은 화면과 관계없이 요청마다 한 번 불립니다.
 * 다른 화면에서 뜰 수 있으므로 어느 일차·장소의 동작인지 함께 적습니다.
 * 로그인 만료(UNAUTHORIZED)는 자동으로 로그아웃되므로 안내하지 않습니다.
 */
function alertCourseWriteFailed(error: unknown, title: string, target: string) {
  if (error instanceof ApiError && error.code === ErrorCode.UNAUTHORIZED) {
    return;
  }
  Alert.alert(title, `${target}\n목록을 확인하고 다시 시도해 주세요.`);
}

/** 안내에 쓰는 동작 대상 이름. 예: "2일차 · 경복궁", "2일차 · 경복궁 외 2곳" */
function getCourseWriteTarget(day: number, placeNames: string[]) {
  const [first, ...rest] = placeNames;
  if (first === undefined) return `${day}일차`;
  const name = rest.length === 0 ? first : `${first} 외 ${rest.length}곳`;
  return `${day}일차 · ${name}`;
}

/** 담기 요청 값. day·placeNames 는 실패 안내에만 씁니다. */
type AddCoursePlacesVariables = {
  courseId: number;
  placeIds: number[];
  day: number;
  placeNames: string[];
};

/**
 * 일차에 장소들을 한 번에 추가합니다(고른 순서대로 그 일차 DINNER 끝).
 * 한 곳만 담을 때도 placeIds 에 하나만 넣어 부릅니다.
 * 성공하면 응답(추가된 그 일차)을 캐시에 넣어 일차 목록과 담긴 일차 배지가 함께 바뀝니다.
 * 실패하면 여기서 안내합니다(alertCourseWriteFailed). 화면은 실패 안내를 따로 띄우지 않습니다.
 */
export function useAddCoursePlaces(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [...getCourseWriteMutationKey(tripId), 'add'],
    // 오프라인이어도 대기하지 않고 바로 보내 실패로 끝냅니다. (아래 COURSE_WRITE_NETWORK_MODE)
    networkMode: COURSE_WRITE_NETWORK_MODE,
    mutationFn: ({ courseId, placeIds }: AddCoursePlacesVariables) =>
      addCoursePlaces(tripId, courseId, { place_ids: placeIds }),
    onSuccess: added => putCourseByVersion(queryClient, tripId, added),
    onError: (error, { day, placeNames }) => {
      const target = getCourseWriteTarget(day, placeNames);
      // 화면은 상한을 미리 막지만, 다른 멤버가 같은 일차에 먼저 담으면 서버가 거절합니다.
      if (
        error instanceof ApiError &&
        error.code === ErrorCode.COURSE_PLACE_LIMIT_EXCEEDED
      ) {
        Alert.alert(
          '일정이 가득 찼어요',
          `${target}\n하루에 ${MAX_PLACES_PER_DAY}곳까지 담을 수 있어요.`,
        );
        return;
      }
      alertCourseWriteFailed(error, '일정에 담지 못했어요', target);
    },
    // 성공이면 다른 일차의 변경까지, 실패면 서버에 실제로 담겼는지(응답만 잃었을 수 있음)
    // 다시 받아 옵니다. 시작만 하고 기다리지 않습니다. (잠금은 요청 동안만)
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: getCoursesQueryKey(tripId),
      });
      // 서버는 일차에 담은 장소를 북마크에도 넣으므로 북마크 목록과 장소 목록의 북마크 표시도 다시 받습니다.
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
 * AI 비서가 제안한 일정을 코스에 등록합니다. 메시지마다 따로 진행 상태를 가집니다.
 * onRegistered, onUnconfirmed 는 화면을 벗어나도 불립니다.
 */
export function useCreateCoursePlan(
  tripId: number,
  messageId: string,
  onRegistered: () => void,
  onUnconfirmed: () => void,
) {
  const queryClient = useQueryClient();
  const mutationKey = [...getCourseWriteMutationKey(tripId), 'plan', messageId];
  const { mutate } = useMutation({
    mutationKey,
    networkMode: COURSE_WRITE_NETWORK_MODE,
    mutationFn: (body: CreateCoursePlanRequest) =>
      createCoursePlan(tripId, body),
    onSuccess: courses => {
      courses.forEach(course =>
        putCourseByVersion(queryClient, tripId, course),
      );
      onRegistered();
    },
    onError: error => {
      if (
        error instanceof ApiError &&
        error.code === ErrorCode.COURSE_PLACE_LIMIT_EXCEEDED
      ) {
        Alert.alert(
          '일정이 가득 찼어요',
          `하루에 ${MAX_PLACES_PER_DAY}곳까지 담을 수 있어요.`,
        );
        return;
      }
      if (
        error instanceof ApiError &&
        error.code === ErrorCode.COURSE_PLAN_OUTDATED
      ) {
        Alert.alert(
          '여행 정보가 바뀌었어요',
          '여행 날짜나 지역이 달라져 등록하지 않았어요. 일정을 다시 요청해 주세요.',
        );
        return;
      }
      // 4xx 는 서버가 담지 않았다고 답한 것입니다. 시간 초과·연결 끊김·5xx 는 담겼는지 알 수 없습니다.
      const isRejected =
        error instanceof ApiError && error.code >= 40000 && error.code < 50000;
      if (isRejected) {
        alertCourseWriteFailed(
          error,
          '코스에 등록하지 못했어요',
          'AI 추천 일정',
        );
        return;
      }
      onUnconfirmed();
      Alert.alert(
        '등록됐는지 확인하지 못했어요',
        'AI 추천 일정\n코스를 확인한 뒤 다시 시도해 주세요.',
      );
      // 코스를 다시 받을 때까지 등록 중으로 두어, 옛 목록을 보고 또 보내지 않게 합니다.
      return queryClient.invalidateQueries({
        queryKey: getCoursesQueryKey(tripId),
      });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: getCoursesQueryKey(tripId),
      });
      // 서버는 일차에 담은 장소를 북마크에도 넣습니다.
      void queryClient.invalidateQueries({
        queryKey: ['place', 'bookmark', tripId],
      });
      void queryClient.invalidateQueries({
        queryKey: ['place', 'trip', tripId],
      });
    },
  });
  // 화면을 다시 열어도 등록 중인지 알 수 있어야 두 번 등록하지 않습니다.
  const isRegistering = useIsMutating({ mutationKey }) > 0;

  return { register: mutate, isRegistering };
}

/** 삭제 요청 값. day·placeName 은 실패 안내에만 씁니다. */
type DeleteCoursePlaceVariables = {
  courseId: number;
  coursePlaceId: number;
  day: number;
  placeName: string;
};

/**
 * 일차에서 장소 한 줄을 뺍니다.
 * 이미 지워진 장소(COURSE_PLACE_NOT_FOUND)는 성공으로 봅니다. 같은 요청이 두 번 갔거나 다른 멤버가 먼저 지운 경우입니다.
 * 연결된 지출도 서버에서 함께 지워지므로(ON DELETE CASCADE) 지출도 다시 받아 옵니다.
 * 요청 중 화면에서는 variables 로 그 줄을 미리 숨깁니다(캐시는 서버 값만 둡니다).
 * 실패하면 여기서 안내합니다(alertCourseWriteFailed).
 */
export function useDeleteCoursePlace(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [...getCourseWriteMutationKey(tripId), 'delete'],
    networkMode: COURSE_WRITE_NETWORK_MODE,
    mutationFn: async ({
      courseId,
      coursePlaceId,
    }: DeleteCoursePlaceVariables) => {
      try {
        return await deleteCoursePlace(tripId, courseId, coursePlaceId);
      } catch (error) {
        if (isCoursePlaceNotFound(error)) return null;
        throw error;
      }
    },
    onSuccess: (deleted, { courseId, coursePlaceId }) => {
      if (deleted !== null) {
        putCourseByVersion(queryClient, tripId, deleted);
        return;
      }
      // 이미 없는 장소: 다시 조회가 올 때까지 그 줄이 다시 보이지 않게 캐시에서도 뺍니다.
      // version 은 그대로 두므로 다시 조회 결과(같거나 큰 version)가 그대로 들어옵니다.
      queryClient.setQueryData<GetCoursesResponse>(
        getCoursesQueryKey(tripId),
        courses =>
          courses?.map(course =>
            course.course_id === courseId
              ? {
                  ...course,
                  places: course.places.filter(
                    item => item.course_place_id !== coursePlaceId,
                  ),
                }
              : course,
          ),
      );
    },
    onError: (error, { day, placeName }) => {
      const target = getCourseWriteTarget(day, [placeName]);
      // 지출이 연결된 장소는 서버가 거절합니다. 다시 시도해도 같으므로 이유와 풀 조건을 알립니다.
      // (지출은 등록한 사람만 지우거나 고칠 수 있고, 장소 연결을 풀면 지출은 남긴 채 장소를 뺄 수 있습니다)
      // 앱의 지출 화면에 아직 지출 삭제·수정이 없어, 그 화면으로 보내는 버튼은 두지 않습니다.
      if (
        error instanceof ApiError &&
        error.code === ErrorCode.COURSE_PLACE_HAS_EXPENSE
      ) {
        Alert.alert(
          '지출이 연결된 장소예요',
          `${target}\n이 장소에 연결된 지출을 지우거나, 지출에서 장소 연결을 풀어야 뺄 수 있어요. 지출은 등록한 사람만 바꿀 수 있어요.`,
        );
        return;
      }
      alertCourseWriteFailed(error, '삭제하지 못했어요', target);
    },
    // 실패(응답 없음 포함)여도 서버에서는 지워졌을 수 있으므로 코스·지출을 모두 다시 받아 옵니다.
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: getCoursesQueryKey(tripId),
      });
      // 삭제가 지출·정산 내역을 바꿀 수 있어 실패해도 다시 받습니다.
      // 정산 화면이 다시 받는 동안 링크·완료 버튼을 막는 것은 지출 화면 몫입니다(인수인계 문서 1-5).
      void queryClient.invalidateQueries({ queryKey: ['expense'] });
    },
  });
}

/** 옮기기 요청에 필요한 값과, 응답 전까지 화면에 미리 보여 줄 목록 */
export type MoveCoursePlaceVariables = {
  courseId: number;
  coursePlaceId: number;
  section: CourseSection;
  position: number;
  /** 옮긴 뒤의 그 일차 장소 목록(구간·순서대로). 응답 전까지 화면에만 씁니다. */
  preview: CoursePlace[];
  /** 실패 안내에만 씁니다. */
  day: number;
  placeName: string;
};

/**
 * 같은 일차 안에서 장소 한 줄을 옮깁니다.
 * 실패하면 여기서 안내하고 코스를 다시 받아 옵니다. 이미 지워진 장소(COURSE_PLACE_NOT_FOUND)는 따로 안내합니다.
 * 요청 중 화면에서는 variables.preview 로 옮긴 결과를 미리 보여 줍니다(캐시는 서버 값만 둡니다).
 */
export function useMoveCoursePlace(tripId: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationKey: [...getCourseWriteMutationKey(tripId), 'move'],
    networkMode: COURSE_WRITE_NETWORK_MODE,
    mutationFn: ({
      courseId,
      coursePlaceId,
      section,
      position,
    }: MoveCoursePlaceVariables) =>
      moveCoursePlace(tripId, courseId, coursePlaceId, { section, position }),
    onSuccess: moved => putCourseByVersion(queryClient, tripId, moved),
    onError: (error, { day, placeName }) =>
      alertCourseWriteFailed(
        error,
        isCoursePlaceNotFound(error)
          ? '이미 삭제된 장소예요'
          : '옮기지 못했어요',
        getCourseWriteTarget(day, [placeName]),
      ),
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: getCoursesQueryKey(tripId),
      });
    },
  });
}

/** 일차가 꽉 찼는지(하루 상한만큼 담겼는지) 확인합니다. */
export function isCourseFull(course: Course) {
  return course.places.length >= MAX_PLACES_PER_DAY;
}

/** 이 일차에 한 번에 더 담을 수 있는 장소 수: min(한 번 상한, 하루 상한 − 담긴 수). 꽉 찼으면 0 */
export function getAddablePlaceCount(course: Course) {
  return Math.max(
    0,
    Math.min(MAX_PLACES_PER_ADD, MAX_PLACES_PER_DAY - course.places.length),
  );
}

/** 꽉 찬 일차 번호들 (일차 고르기 창에서 고르지 못하게 표시) */
export function getFullDays(courses: Course[]) {
  return courses.filter(isCourseFull).map(course => course.day);
}

/**
 * 코스를 다시 받고, 실패하면 안내합니다. 상한으로 막힌 화면의 [다시 불러오기]와 일차 고르기 창을 열 때 씁니다.
 * 상한은 받아 둔 코스로 판단하는데 코스는 주기적으로 다시 받지 않아, 다른 멤버가 장소를 빼도
 * 한 화면에 머무는 동안에는 계속 막혀 보이기 때문입니다. (2-8 실시간 받기가 생기면 자동으로 풀립니다)
 * 실패를 알리지 않으면 눌러도 그대로라 또 막힌 것처럼 보이므로 안내합니다.
 */
export async function refetchCoursesOrAlert(
  refetch: () => Promise<{ isError: boolean }>,
) {
  const result = await refetch();
  if (result.isError) {
    Alert.alert('일정을 불러오지 못했어요', '잠시 후 다시 시도해 주세요.');
  }
}

/**
 * 고를 수 있는 수를 넘겨 고르려 할 때의 안내.
 * 하루 상한 때문에 줄었으면 일차 기준으로, 아니면 한 번 상한 기준으로 알립니다.
 * 하루 상한 때문일 때만 [다시 불러오기]를 줍니다. 다른 멤버가 장소를 뺐으면 상한이 늘 수 있습니다.
 * (한 번 상한은 다시 받아도 같으므로 주지 않습니다)
 */
export function alertSelectionLimit(
  course: Course | undefined,
  onRefresh: () => void,
) {
  const addable =
    course === undefined ? MAX_PLACES_PER_ADD : getAddablePlaceCount(course);
  if (course === undefined || addable === MAX_PLACES_PER_ADD) {
    Alert.alert(
      '더 고를 수 없어요',
      `한 번에 ${MAX_PLACES_PER_ADD}곳까지 고를 수 있어요.`,
    );
    return;
  }
  Alert.alert(
    '더 고를 수 없어요',
    addable === 0
      ? `${course.day}일차는 하루 ${MAX_PLACES_PER_DAY}곳이 다 찼어요.`
      : `${course.day}일차에는 ${addable}곳만 더 담을 수 있어요. (하루 ${MAX_PLACES_PER_DAY}곳)`,
    [
      { text: '닫기', style: 'cancel' },
      { text: '다시 불러오기', onPress: onRefresh },
    ],
  );
}

/** 이미 지워졌거나 다른 일차·여행의 코스 장소라서 거절된 에러인지 확인합니다. */
export function isCoursePlaceNotFound(error: unknown) {
  return (
    error instanceof ApiError && error.code === ErrorCode.COURSE_PLACE_NOT_FOUND
  );
}

/**
 * 받은 일차 하나를 캐시에 넣습니다. 가진 것보다 version 이 클 때만 바꿉니다.
 * 응답끼리, 또는 응답과 다시 조회가 뒤바뀌어 도착해도 옛 일차가 새 일차를 덮지 않습니다.
 * (실시간 공동 편집에서 웹소켓으로 받은 일차도 이 함수로 넣습니다)
 */
function putCourseByVersion(
  queryClient: QueryClient,
  tripId: number,
  received: Course,
) {
  queryClient.setQueryData<GetCoursesResponse>(
    getCoursesQueryKey(tripId),
    courses =>
      courses?.map(course =>
        course.course_id === received.course_id &&
        received.version > course.version
          ? received
          : course,
      ),
  );
}

/**
 * 코스를 지금 시점 이후의 새 조회로 다시 받습니다(놓친 변경 따라잡기, 여행 날짜 수정 뒤).
 * 진행 중인 조회가 있으면 취소하고 새로 보냅니다. 그 조회는 이 시점 전에 옛 목록을 읽었을 수 있어
 * 재사용하면 그 사이의 변경(끊긴 동안의 변경, 방금 받은 메시지)이 빠지기 때문입니다.
 */
export function refreshCourses(queryClient: QueryClient, tripId: number) {
  return queryClient.invalidateQueries({
    queryKey: getCoursesQueryKey(tripId),
  });
}

/**
 * 웹소켓으로 받은 일차 하나를 캐시에 넣습니다(다른 멤버의 담기·삭제·옮기기·날짜 수정, 내 동작도 같이 옴).
 * - 가진 version 보다 크면 교체, 같거나 작으면 무시합니다(내 동작은 HTTP 응답으로 이미 반영됨).
 * - 2 이상 건너뛰었으면 그 사이 메시지를 놓친 것이라(연결이 잠깐 끊김 등) 다른 일차도 옛 값일 수 있어 전체를 다시 받습니다.
 *   받은 일차는 그 일차 전체라 먼저 넣어 두고, 다시 받은 결과는 mergeCourses 가 version 으로 합칩니다.
 * - 아직 코스를 못 받았으면(첫 조회 중) 넣을 목록이 없으므로 새 조회를 보냅니다. 진행 중인 첫 조회는 이 메시지보다
 *   먼저 옛 목록을 읽었을 수 있고, 서버는 커밋한 뒤에 보내므로 지금 시작한 조회는 이 변경을 포함합니다.
 *   모르는 일차면 전체를 다시 받습니다.
 * 모양이 다른 메시지는 넣지 않고 서버 목록을 다시 받습니다.
 */
export function applyReceivedCourse(
  queryClient: QueryClient,
  tripId: number,
  body: unknown,
) {
  // 형식이 틀리면 캐시에 넣지 않습니다. 그 메시지가 알리려던 변경을 놓치지 않게 서버 목록을 다시 받습니다.
  if (!isCourseMessage(body)) {
    void refreshCourses(queryClient, tripId);
    return;
  }
  const courses = queryClient.getQueryData<GetCoursesResponse>(
    getCoursesQueryKey(tripId),
  );
  if (courses === undefined) {
    void refreshCourses(queryClient, tripId);
    return;
  }
  const current = courses.find(course => course.course_id === body.course_id);
  if (current === undefined) {
    void refreshCourses(queryClient, tripId);
    return;
  }
  if (body.version <= current.version) return;
  putCourseByVersion(queryClient, tripId, body);
  if (body.version > current.version + 1) {
    void refreshCourses(queryClient, tripId);
  }
}

/** 서버가 보낸 일차 하나(조회 응답의 원소와 같은 모양)인지 확인합니다. */
function isCourseMessage(value: unknown): value is Course {
  if (typeof value !== 'object' || value === null) return false;
  const course = value as Partial<Record<keyof Course, unknown>>;
  return (
    typeof course.course_id === 'number' &&
    typeof course.day === 'number' &&
    typeof course.version === 'number' &&
    (course.date === null || typeof course.date === 'string') &&
    Array.isArray(course.places) &&
    course.places.every(isCoursePlaceMessage)
  );
}

function isCoursePlaceMessage(value: unknown): value is CoursePlace {
  if (typeof value !== 'object' || value === null) return false;
  const coursePlace = value as Partial<Record<keyof CoursePlace, unknown>>;
  return (
    typeof coursePlace.course_place_id === 'number' &&
    typeof coursePlace.position === 'number' &&
    typeof coursePlace.section === 'string' &&
    COURSE_SECTIONS.includes(coursePlace.section as CourseSection) &&
    isCoursePlaceInfo(coursePlace.place)
  );
}

/** 코스 장소 안의 장소 정보. 화면이 그대로 쓰는 필드(이름·좌표·대분류 등)의 자료형을 확인합니다. */
function isCoursePlaceInfo(value: unknown): value is CoursePlace['place'] {
  if (typeof value !== 'object' || value === null) return false;
  const place = value as Partial<Record<keyof CoursePlace['place'], unknown>>;
  return (
    typeof place.place_id === 'number' &&
    typeof place.place_name === 'string' &&
    typeof place.category_name === 'string' &&
    typeof place.x === 'number' &&
    typeof place.y === 'number' &&
    (place.detail === null || typeof place.detail === 'string') &&
    (place.thumbnail_url === null || typeof place.thumbnail_url === 'string')
  );
}

/** 다시 조회 결과에서 일차마다 version 이 큰 쪽을 남깁니다. 같으면 조회 결과를 씁니다. */
function mergeCourses(
  cached: GetCoursesResponse | undefined,
  fetched: GetCoursesResponse,
): GetCoursesResponse {
  if (cached === undefined) return fetched;
  return fetched.map(course => {
    const current = cached.find(item => item.course_id === course.course_id);
    return current !== undefined && current.version > course.version
      ? current
      : course;
  });
}

/** 이 장소가 담긴 일차들. "어느 일차에 담겼는지"의 원본은 코스 데이터입니다. */
export function getCourseDays(courses: Course[], placeId: number): number[] {
  return courses
    .filter(course =>
      course.places.some(item => item.place.place_id === placeId),
    )
    .map(course => course.day);
}

/**
 * 일차 목록(드래그 목록)의 한 줄.
 * 드래그 목록은 구간을 나누지 못하므로 구간 제목도 한 줄로 넣어 펼칩니다. 장소 줄만 끌 수 있습니다.
 */
export type CourseRow =
  | { type: 'HEADER'; key: string; section: CourseSection }
  | { type: 'EMPTY'; key: string; section: CourseSection }
  | { type: 'PLACE'; key: string; place: CoursePlace };

/** 장소 줄과 지도 마커가 함께 쓰는 키 */
export function getCoursePlaceKey(coursePlace: CoursePlace) {
  return String(coursePlace.course_place_id);
}

/**
 * 정렬된 장소들을 구간 제목과 섞어 한 줄 목록으로 펼칩니다.
 * 장소가 없는 구간에는 제목 아래에 빈 줄을 넣습니다(그 자리에도 끌어 놓을 수 있게).
 */
export function toCourseRows(places: CoursePlace[]): CourseRow[] {
  return COURSE_SECTIONS.flatMap((section): CourseRow[] => {
    const sectionPlaces = places.filter(place => place.section === section);
    const header: CourseRow = {
      type: 'HEADER',
      key: `header-${section}`,
      section,
    };
    if (sectionPlaces.length === 0) {
      return [header, { type: 'EMPTY', key: `empty-${section}`, section }];
    }
    return [
      header,
      ...sectionPlaces.map((place): CourseRow => ({
        type: 'PLACE',
        key: getCoursePlaceKey(place),
        place,
      })),
    ];
  });
}

/**
 * 드래그로 놓은 결과를 옮기기 요청 값으로 바꿉니다.
 * from, to 는 toCourseRows(places) 목록의 위치입니다(드래그 목록이 알려 주는 값).
 * 놓은 자리 바로 위 제목의 구간과 그 구간 안에서 몇 번째인지를 구합니다.
 * 첫 제목보다 위에 놓으면 아침 1번째입니다. 제자리에 놓았으면 null 입니다.
 */
export function getMoveTarget(
  places: CoursePlace[],
  from: number,
  to: number,
): Omit<MoveCoursePlaceVariables, 'courseId' | 'day' | 'placeName'> | null {
  const rows = toCourseRows(places);
  const movingRow = rows[from];
  if (movingRow?.type !== 'PLACE') return null;
  const moving = movingRow.place;

  const moved = fromCourseRows(reorderItems(rows, from, to));
  const target = moved.find(
    item => item.course_place_id === moving.course_place_id,
  );
  if (target === undefined) return null;
  const position =
    moved.filter(item => item.section === target.section).indexOf(target) + 1;
  const originalPosition =
    places.filter(item => item.section === moving.section).indexOf(moving) + 1;
  if (target.section === moving.section && position === originalPosition) {
    return null;
  }

  return {
    coursePlaceId: moving.course_place_id,
    section: target.section,
    position,
    preview: renumberPlaces(moved),
  };
}

/**
 * 펼친 목록을 다시 장소들로 묶습니다.
 * 위에서부터 읽으며, 장소는 바로 위에 있는 제목의 구간이 됩니다.
 * 첫 제목보다 위에 놓인 장소는 아침이 됩니다.
 */
function fromCourseRows(rows: CourseRow[]): CoursePlace[] {
  let currentSection: CourseSection = COURSE_SECTIONS[0];
  return rows.flatMap(row => {
    if (row.type === 'HEADER') {
      currentSection = row.section;
      return [];
    }
    if (row.type === 'EMPTY') return [];
    return [{ ...row.place, section: currentSection }];
  });
}

/** 구간마다 position 을 1부터 다시 매깁니다(서버가 하는 것과 같게). */
function renumberPlaces(places: CoursePlace[]): CoursePlace[] {
  const positions: Record<CourseSection, number> = {
    MORNING: 0,
    LUNCH: 0,
    DINNER: 0,
  };
  return places.map(place => {
    positions[place.section] += 1;
    return { ...place, position: positions[place.section] };
  });
}

function sortCourses(courses: GetCoursesResponse): Course[] {
  return [...courses]
    .sort((a, b) => a.day - b.day)
    .map(course => ({
      ...course,
      places: [...course.places].sort(compareCoursePlaces),
    }));
}

function compareCoursePlaces(a: CoursePlace, b: CoursePlace) {
  const sectionDiff = SECTION_ORDER[a.section] - SECTION_ORDER[b.section];
  return sectionDiff !== 0 ? sectionDiff : a.position - b.position;
}
