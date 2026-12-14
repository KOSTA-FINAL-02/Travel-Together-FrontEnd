import { request } from '@/api/client';
import { getMockCourses } from '@/api/course.mock';
import type { GetCoursesResponse } from '@/types/course';

/** true 면 서버 대신 api/course.mock.ts 의 임시 응답을 씁니다. (백엔드 완성 전까지) */
const USE_MOCK_API = process.env.EXPO_PUBLIC_USE_MOCK_API === 'true';

/** 여행의 전체 일차 코스를 조회합니다. 장소가 없는 일차도 포함됩니다. */
export function getCourses(tripId: number, signal?: AbortSignal) {
  if (USE_MOCK_API) return getMockCourses();
  return request<GetCoursesResponse>(`/trips/${tripId}/courses`, { signal });
}
