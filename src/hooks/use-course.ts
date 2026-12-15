import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError } from '@/api/client';
import {
  COURSE_VERSION_CONFLICT_CODE,
  getCourses,
  updateCourse,
} from '@/api/course';
import type {
  Course,
  CoursePlace,
  CourseSection,
  GetCoursesResponse,
  UpdateCourseRequest,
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

/**
 * 코스 저장 요청의 이름표. 여행별로 나눕니다.
 * 화면 밖(여행 탭 바)에서도 그 여행이 저장 중인지 queryClient.isMutating 으로 확인할 수 있게 합니다.
 */
export function getUpdateCourseMutationKey(tripId: number) {
  return ['course', 'update', tripId];
}

/**
 * 코스를 다시 조회하는 함수를 돌려줍니다. 최신 목록을 받았으면 true, 못 받았으면 false 입니다.
 * 저장 뒤 다시 조회와 충돌 안내의 [다시 불러오기]가 함께 씁니다.
 */
export function useRefetchCourses(tripId: number) {
  const queryClient = useQueryClient();

  return async function refetchCourses() {
    const queryKey = ['course', tripId];
    const countBefore =
      queryClient.getQueryState(queryKey)?.dataUpdateCount ?? 0;
    try {
      // throwOnError 가 없으면 다시 조회에 실패해도 조용히 끝나 성공과 구분할 수 없습니다.
      await queryClient.invalidateQueries({ queryKey }, { throwOnError: true });
    } catch {
      return false;
    }
    // 오프라인으로 조회가 일시 중지되면 에러 없이 끝납니다.
    // 그래서 데이터를 받은 횟수가 늘었을 때만 받은 것으로 봅니다.
    // 받은 시각(dataUpdatedAt)은 기기 시계 값이라, 시계가 뒤로 조정되면 받았어도 줄어들 수 있어 쓰지 않습니다.
    const countAfter =
      queryClient.getQueryState(queryKey)?.dataUpdateCount ?? 0;
    return countAfter > countBefore;
  };
}

type UpdateCourseVariables = { courseId: number; body: UpdateCourseRequest };

/**
 * 저장 결과. 버전 충돌(40900)은 에러가 아니라 결과로 돌려줍니다.
 * hasLatestCourses: 충돌 뒤 다시 조회해서 최신 목록을 받았는지
 */
export type UpdateCourseResult =
  { type: 'SAVED' } | { type: 'CONFLICT'; hasLatestCourses: boolean };

/**
 * 일차 하나를 저장합니다.
 * 성공하거나 버전 충돌이면 코스를 다시 조회하고, 그 조회가 끝난 뒤에 화면 쪽 콜백이 불립니다.
 * (기다리지 않으면 보기 모드로 돌아갔을 때 옛 목록이 잠깐 보였다가 바뀝니다.)
 * 충돌이 아닌 실패(네트워크 등)는 에러로 던집니다.
 */
export function useUpdateCourse(tripId: number) {
  const queryClient = useQueryClient();
  const queryKey = ['course', tripId];
  const refetchCourses = useRefetchCourses(tripId);

  async function saveCourse({
    courseId,
    body,
  }: UpdateCourseVariables): Promise<UpdateCourseResult> {
    let saved: Course;
    try {
      saved = await updateCourse(tripId, courseId, body);
    } catch (error) {
      if (!isCourseVersionConflict(error)) throw error;
      return { type: 'CONFLICT', hasLatestCourses: await refetchCourses() };
    }

    // 다시 조회에 실패해도 저장한 일차(새 version 포함)는 맞게 보이도록 응답을 캐시에 먼저 넣습니다.
    queryClient.setQueryData<GetCoursesResponse>(queryKey, courses =>
      courses?.map(course =>
        course.course_id === saved.course_id ? saved : course,
      ),
    );
    // 다른 일차의 변경까지 받아 옵니다. 실패해도 저장은 끝났으므로 결과는 SAVED 입니다.
    await refetchCourses();
    return { type: 'SAVED' };
  }

  return useMutation({
    mutationKey: getUpdateCourseMutationKey(tripId),
    mutationFn: saveCourse,
  });
}

/** 다른 멤버가 먼저 저장해서 거절된 에러인지 확인합니다. */
function isCourseVersionConflict(error: unknown) {
  return (
    error instanceof ApiError && error.code === COURSE_VERSION_CONFLICT_CODE
  );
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
