import { ApiError, request } from '@/api/client';
import {
  addMockCoursePlaces,
  deleteMockCoursePlace,
  getMockCourses,
  moveMockCoursePlace,
} from '@/api/course.mock';
import type {
  AddCoursePlacesRequest,
  AddCoursePlacesResponse,
  CreateCoursePlanRequest,
  CreateCoursePlanResponse,
  DeleteCoursePlaceResponse,
  GetCoursesResponse,
  MoveCoursePlaceRequest,
  MoveCoursePlaceResponse,
} from '@/types/course';

/** true 면 서버 대신 api/course.mock.ts 의 임시 응답을 씁니다. (백엔드 완성 전까지) */
const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';

/**
 * 코스 요청(조회·추가·삭제·옮기기)의 대기 상한. 넘으면 실패로 보고 요청을 취소합니다.
 * 추가·삭제·옮기기 중에는 그 여행의 다른 코스 동작을 막으므로 응답이 오지 않아도 잠긴 채 남지 않게 합니다.
 * (앱 전체 요청 상한이 client.ts 에 정해지면 그쪽으로 옮깁니다)
 */
const COURSE_REQUEST_TIMEOUT_MS = 15_000;

/**
 * 여행의 전체 일차 코스를 조회합니다. 장소가 없는 일차도 포함됩니다.
 * COURSE_REQUEST_TIMEOUT_MS 안에 응답이 없으면 요청을 취소하고 ApiError(0)으로 실패합니다.
 * (네트워크 문제로 보므로 query-client 설정대로 다시 시도합니다)
 * signal 은 TanStack Query 가 넘기는 취소 신호입니다. 로그아웃 등으로 취소하면 요청을 끊습니다.
 */
export function getCourses(tripId: number, signal?: AbortSignal) {
  const controller = new AbortController();
  // TanStack Query 의 취소도 이 요청을 끊도록 이어 둡니다.
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const response = USE_MOCK_API
    ? getMockCourses()
    : request<GetCoursesResponse>(`/trips/${tripId}/courses`, {
        signal: controller.signal,
      });
  return withTimeout(
    response,
    COURSE_REQUEST_TIMEOUT_MS,
    '응답이 늦어 코스를 불러오지 못했어요.',
    abort,
  ).finally(() => signal?.removeEventListener('abort', abort));
}

/**
 * 일차에 장소들을 한 번에 추가합니다. 서버가 배열 순서대로 그 일차 DINNER 끝에 넣습니다.
 * COURSE_REQUEST_TIMEOUT_MS 안에 응답이 없으면 요청을 취소하고 ApiError(0)으로 실패합니다.
 * (이때 서버가 담았는지는 알 수 없으므로, 훅이 코스를 다시 받아 확인합니다)
 */
export function addCoursePlaces(
  tripId: number,
  courseId: number,
  body: AddCoursePlacesRequest,
) {
  const controller = new AbortController();
  const response = USE_MOCK_API
    ? addMockCoursePlaces(courseId, body)
    : request<AddCoursePlacesResponse>(
        `/trips/${tripId}/courses/${courseId}/places`,
        { method: 'POST', body, signal: controller.signal },
      );
  return withTimeout(
    response,
    COURSE_REQUEST_TIMEOUT_MS,
    '응답이 늦어 일정에 담지 못했어요.',
    () => controller.abort(),
  );
}

/**
 * 여러 일차에 구간을 정해 장소를 한 번에 추가합니다. (AI 비서의 일정 등록)
 * 시간 초과 처리는 addCoursePlaces 와 같습니다.
 */
export function createCoursePlan(
  tripId: number,
  body: CreateCoursePlanRequest,
) {
  const controller = new AbortController();
  const response = request<CreateCoursePlanResponse>(
    `/trips/${tripId}/courses/places`,
    { method: 'POST', body, signal: controller.signal },
  );
  return withTimeout(
    response,
    COURSE_REQUEST_TIMEOUT_MS,
    '응답이 늦어 코스에 등록하지 못했어요.',
    () => controller.abort(),
  );
}

/**
 * 일차에서 장소 한 줄을 뺍니다.
 * COURSE_REQUEST_TIMEOUT_MS 안에 응답이 없으면 요청을 취소하고 ApiError(0)으로 실패합니다.
 * (이때 서버가 지웠는지는 알 수 없으므로, 훅이 코스를 다시 받아 확인합니다)
 *
 * 버전 조건 없이 장소 행(course_place_id)을 지정해 지웁니다. 의도한 설계입니다.
 * 다른 멤버가 그 행을 방금 옮겼어도 "이 장소를 뺀다"는 뜻은 같으므로 그대로 지웁니다.
 * 일차 전체를 덮어쓰지 않으므로 다른 장소에는 영향이 없습니다.
 * 지출이 연결된 장소를 지울 때의 처리(막기·확인·연쇄 삭제)는 서버 정책입니다(인수인계 문서 1-5).
 */
export function deleteCoursePlace(
  tripId: number,
  courseId: number,
  coursePlaceId: number,
) {
  const controller = new AbortController();
  const response = USE_MOCK_API
    ? deleteMockCoursePlace(courseId, coursePlaceId)
    : request<DeleteCoursePlaceResponse>(
        `/trips/${tripId}/courses/${courseId}/places/${coursePlaceId}`,
        { method: 'DELETE', signal: controller.signal },
      );
  return withTimeout(
    response,
    COURSE_REQUEST_TIMEOUT_MS,
    '응답이 늦어 삭제하지 못했어요.',
    () => controller.abort(),
  );
}

/**
 * 같은 일차 안에서 장소 한 줄을 옮깁니다(구간 바꾸기 포함).
 * COURSE_REQUEST_TIMEOUT_MS 안에 응답이 없으면 요청을 취소하고 ApiError(0)으로 실패합니다.
 */
export function moveCoursePlace(
  tripId: number,
  courseId: number,
  coursePlaceId: number,
  body: MoveCoursePlaceRequest,
) {
  const controller = new AbortController();
  const response = USE_MOCK_API
    ? moveMockCoursePlace(courseId, coursePlaceId, body)
    : request<MoveCoursePlaceResponse>(
        `/trips/${tripId}/courses/${courseId}/places/${coursePlaceId}`,
        { method: 'PATCH', body, signal: controller.signal },
      );
  return withTimeout(
    response,
    COURSE_REQUEST_TIMEOUT_MS,
    '응답이 늦어 옮기지 못했어요.',
    () => controller.abort(),
  );
}

/**
 * promise 가 ms 안에 끝나지 않으면 onTimeout 을 부르고 실패로 끝냅니다.
 * 먼저 끝나는 쪽의 결과를 씁니다. (목 API 는 취소를 모르지만 여기서 먼저 끝내므로 시험할 수 있습니다)
 */
function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string,
  onTimeout: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onTimeout();
      // 코드 0 은 서버에 연결하지 못했을 때와 같은 연결 문제입니다.
      reject(new ApiError(0, message));
    }, ms);
  });
  // 응답이 먼저 오면 타이머를 지워 뒤늦게 실패하지 않게 합니다.
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
