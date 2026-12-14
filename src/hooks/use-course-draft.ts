import { useState } from 'react';

import type {
  Course,
  CoursePlace,
  CourseSection,
  UpdateCourseRequest,
} from '@/types/course';

/**
 * 수정 중인 장소 한 줄.
 * 배열 순서가 곧 순서입니다(아침 → 점심 → 저녁, 그 안의 순서).
 * position 은 저장할 때 구간마다 다시 매기므로 여기에는 두지 않습니다.
 */
export type DraftPlace = {
  /** 목록·지도에서 쓰는 고유 키. 새로 추가한 장소도 겹치지 않게 문자열로 둡니다. */
  key: string;
  /** 새로 추가한 장소는 null */
  coursePlaceId: number | null;
  section: CourseSection;
  description: string | null;
  place: CoursePlace['place'];
  /** 휴지통 → true, 되돌리기 → false. 저장할 때 true 인 장소는 빠집니다. */
  isDeleted: boolean;
};

/** 수정 모드의 초안. 일차 하나를 고칩니다. */
export type CourseDraft = {
  courseId: number;
  day: number;
  /** 수정을 시작할 때 본 version. 저장 요청에 그대로 보냅니다. */
  version: number;
  places: DraftPlace[];
  /** 수정을 시작할 때의 목록. 바뀐 게 있는지 비교할 때만 씁니다. */
  originalPlaces: DraftPlace[];
};

/**
 * 일정 수정 모드의 초안을 관리합니다.
 * 서버 데이터(TanStack Query 캐시)는 그대로 두고, 복사본을 이 화면의 useState 에서 고칩니다.
 * draft 가 null 이면 보기 모드입니다.
 */
export function useCourseDraft() {
  const [draft, setDraft] = useState<CourseDraft | null>(null);

  /** 정렬된 코스(useCourses 결과)를 복사해 수정 모드를 시작합니다. */
  function startEditing(course: Course) {
    const places = course.places.map(toDraftPlace);
    setDraft({
      courseId: course.course_id,
      day: course.day,
      version: course.version,
      places,
      originalPlaces: places,
    });
  }

  /** 삭제 표시를 켜고 끕니다. (휴지통 ↔ 되돌리기) */
  function toggleDeleted(key: string) {
    setDraft(current =>
      current === null
        ? null
        : {
            ...current,
            places: current.places.map(place =>
              place.key === key
                ? { ...place, isDeleted: !place.isDeleted }
                : place,
            ),
          },
    );
  }

  /** 초안을 버리고 보기 모드로 돌아갑니다. */
  function stopEditing() {
    setDraft(null);
  }

  return { draft, startEditing, toggleDeleted, stopEditing };
}

/**
 * 초안을 저장 요청(PUT) 모양으로 바꿉니다.
 * 삭제 표시된 장소는 빼고, 구간마다 position 을 1부터 다시 매깁니다.
 */
export function toUpdateCourseRequest(draft: CourseDraft): UpdateCourseRequest {
  return { version: draft.version, places: toRequestPlaces(draft.places) };
}

/** 수정을 시작할 때와 비교해 저장할 내용이 바뀌었는지 확인합니다. */
export function isDraftChanged(draft: CourseDraft) {
  return (
    JSON.stringify(toRequestPlaces(draft.places)) !==
    JSON.stringify(toRequestPlaces(draft.originalPlaces))
  );
}

function toRequestPlaces(places: DraftPlace[]): UpdateCourseRequest['places'] {
  const lastPositions: Record<CourseSection, number> = {
    MORNING: 0,
    LUNCH: 0,
    DINNER: 0,
  };
  return places
    .filter(place => !place.isDeleted)
    .map(place => {
      lastPositions[place.section] += 1;
      return {
        course_place_id: place.coursePlaceId,
        place_id: place.place.place_id,
        section: place.section,
        position: lastPositions[place.section],
        description: place.description,
      };
    });
}

/** 서버의 코스 장소 하나를 초안 한 줄로 바꿉니다. 보기 모드에서도 같은 모양으로 씁니다. */
export function toDraftPlace(coursePlace: CoursePlace): DraftPlace {
  return {
    key: `saved-${coursePlace.course_place_id}`,
    coursePlaceId: coursePlace.course_place_id,
    section: coursePlace.section,
    description: coursePlace.description,
    place: coursePlace.place,
    isDeleted: false,
  };
}
