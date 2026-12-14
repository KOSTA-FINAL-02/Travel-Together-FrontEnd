import { useQuery } from '@tanstack/react-query';

import { getCourses } from '@/api/course';
import type {
  Course,
  CoursePlace,
  CourseSection,
  GetCoursesResponse,
} from '@/types/course';

/** 하루 안의 구간 순서. 서버 정렬(알파벳순)에 기대지 않고 여기서 정합니다. */
const SECTION_ORDER: Record<CourseSection, number> = {
  MORNING: 0,
  LUNCH: 1,
  DINNER: 2,
};

/**
 * 여행의 전체 일차 코스를 조회합니다.
 * 일차는 day 순, 장소는 아침 → 점심 → 저녁, 같은 구간 안에서는 position 순으로 정렬해 돌려줍니다.
 */
export function useCourses(tripId: number) {
  return useQuery({
    queryKey: ['course', tripId],
    queryFn: ({ signal }) => getCourses(tripId, signal),
    // 주소의 tripId 가 숫자가 아니면(NaN) 요청하지 않습니다.
    enabled: Number.isInteger(tripId),
    // 캐시에는 서버 원본을 두고, 화면에는 정렬된 값을 줍니다.
    select: sortCourses,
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
