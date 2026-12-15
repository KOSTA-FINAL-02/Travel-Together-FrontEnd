import { request } from '@/api/client';
import { getMockCourses, updateMockCourse } from '@/api/course.mock';
import type {
  GetCoursesResponse,
  UpdateCourseRequest,
  UpdateCourseResponse,
} from '@/types/course';

/** true 면 서버 대신 api/course.mock.ts 의 임시 응답을 씁니다. (백엔드 완성 전까지) */
const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';

/** 다른 멤버가 먼저 저장해서 version 이 달라졌을 때 서버가 주는 에러 코드 */
export const COURSE_VERSION_CONFLICT_CODE = 40900;

/** 여행의 전체 일차 코스를 조회합니다. 장소가 없는 일차도 포함됩니다. */
export function getCourses(tripId: number, signal?: AbortSignal) {
  if (USE_MOCK_API) return getMockCourses();
  return request<GetCoursesResponse>(`/trips/${tripId}/courses`, { signal });
}

/** 일차 하나의 장소 목록을 통째로 저장합니다. */
export function updateCourse(
  tripId: number,
  courseId: number,
  body: UpdateCourseRequest,
) {
  if (USE_MOCK_API) return updateMockCourse(courseId, body);
  return request<UpdateCourseResponse>(`/trips/${tripId}/courses/${courseId}`, {
    method: 'PUT',
    body,
  });
}
