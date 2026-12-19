import { ApiError, request } from '@/api/client';
import {
  addMockCoursePlaces,
  getMockCourses,
  updateMockCourse,
} from '@/api/course.mock';
import type {
  AddCoursePlacesRequest,
  AddCoursePlacesResponse,
  GetCoursesResponse,
  UpdateCourseRequest,
  UpdateCourseResponse,
} from '@/types/course';

/** true 면 서버 대신 api/course.mock.ts 의 임시 응답을 씁니다. (백엔드 완성 전까지) */
const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';

/** 다른 멤버가 먼저 저장해서 version 이 달라졌을 때 서버가 주는 에러 코드 */
export const COURSE_VERSION_CONFLICT_CODE = 40900;

/**
 * 코스를 바꾸는 요청(저장·장소 추가)의 대기 상한. 넘으면 실패로 보고 요청을 취소합니다.
 * 저장 중에는 화면 나가기를, 추가 중에는 여행 전체의 [일정 수정]·담기를 막으므로
 * 응답이 오지 않아도 잠긴 채 남지 않게 합니다.
 * (앱 전체 요청 상한이 client.ts 에 정해지면 그쪽으로 옮깁니다)
 */
const COURSE_WRITE_TIMEOUT_MS = 15_000;

/** 여행의 전체 일차 코스를 조회합니다. 장소가 없는 일차도 포함됩니다. */
export function getCourses(tripId: number, signal?: AbortSignal) {
  if (USE_MOCK_API) return getMockCourses();
  return request<GetCoursesResponse>(`/trips/${tripId}/courses`, { signal });
}

/**
 * 일차 하나의 장소 목록을 통째로 저장합니다.
 * COURSE_WRITE_TIMEOUT_MS 안에 응답이 없으면 요청을 취소하고 ApiError(0)으로 실패합니다.
 */
export function updateCourse(
  tripId: number,
  courseId: number,
  body: UpdateCourseRequest,
) {
  const controller = new AbortController();
  const response = USE_MOCK_API
    ? updateMockCourse(courseId, body)
    : request<UpdateCourseResponse>(`/trips/${tripId}/courses/${courseId}`, {
        method: 'PUT',
        body,
        signal: controller.signal,
      });
  return withTimeout(response, COURSE_WRITE_TIMEOUT_MS, () =>
    controller.abort(),
  );
}

/**
 * 일차에 장소들을 한 번에 추가합니다. 서버가 배열 순서대로 그 일차 DINNER 끝에 넣습니다.
 * 주소는 백엔드와 정하기 전의 임시 제안입니다. 실시간 공동 편집이 정해지면 웹소켓 동작으로 바뀝니다.
 * COURSE_WRITE_TIMEOUT_MS 안에 응답이 없으면 요청을 취소하고 ApiError(0)으로 실패합니다.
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
  return withTimeout(response, COURSE_WRITE_TIMEOUT_MS, () =>
    controller.abort(),
  );
}

/**
 * promise 가 ms 안에 끝나지 않으면 onTimeout 을 부르고 실패로 끝냅니다.
 * 먼저 끝나는 쪽의 결과를 씁니다. (목 API 는 취소를 모르지만 여기서 먼저 끝내므로 시험할 수 있습니다)
 */
function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  onTimeout: () => void,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      onTimeout();
      // 코드 0 은 서버에 연결하지 못했을 때와 같은 연결 문제입니다.
      reject(new ApiError(0, '응답이 늦어 저장하지 못했어요.'));
    }, ms);
  });
  // 응답이 먼저 오면 타이머를 지워 뒤늦게 실패하지 않게 합니다.
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}
