import { useEffect, useId } from 'react';
import { Alert } from 'react-native';
import { reorderItems } from 'react-native-reorderable-list';

import type {
  Course,
  CoursePlace,
  CourseSection,
  UpdateCourseRequest,
} from '@/types/course';
import { queryClient } from '@/api/query-client';
import { getUpdateCourseMutationKey } from '@/hooks/use-course';
import { useCourseDraftStore } from '@/stores/course-draft-store';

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
  /**
   * 수정을 시작한 코스 화면의 고유 번호.
   * 같은 여행 화면이 두 개 겹쳐 열려도, 화면은 자기가 시작한 초안만 보여 주고 고치고 비웁니다.
   */
  ownerId: string;
  /**
   * 수정 회차 번호. 수정을 시작할 때마다 새 번호가 붙고, 삭제·드래그로 초안이 바뀌어도 그대로입니다.
   * 오래 걸리는 작업(다시 불러오기)이 끝났을 때, 시작한 회차가 아직 진행 중인지 확인하는 데 씁니다.
   */
  sessionId: number;
  courseId: number;
  day: number;
  /** 수정을 시작할 때 본 version. 저장 요청에 그대로 보냅니다. */
  version: number;
  places: DraftPlace[];
  /** 수정을 시작할 때의 목록. 바뀐 게 있는지 비교할 때만 씁니다. */
  originalPlaces: DraftPlace[];
};

/** 마지막으로 붙인 수정 회차 번호. 시계가 아니라 숫자를 늘려 만듭니다. */
let lastSessionId = 0;

/** 화면에 보여 줄 구간 순서 */
export const COURSE_SECTIONS: CourseSection[] = ['MORNING', 'LUNCH', 'DINNER'];

/**
 * 수정 목록(드래그 목록)의 한 줄.
 * 드래그 목록은 구간을 나누지 못하므로 구간 제목도 한 줄로 넣어 펼칩니다.
 * 장소 줄만 끌 수 있습니다.
 */
export type EditRow =
  | { type: 'HEADER'; key: string; section: CourseSection }
  | { type: 'EMPTY'; key: string; section: CourseSection }
  | { type: 'PLACE'; key: string; place: DraftPlace };

/**
 * 일정 수정 모드의 초안을 관리합니다.
 * 서버 데이터(TanStack Query 캐시)는 그대로 두고, 작업본을 course-draft-store 에서 고칩니다.
 * 여행 탭 바도 이 store 를 보고 저장하지 않은 변경이 있는지 알 수 있습니다.
 * draft 가 null 이면 보기 모드입니다. 코스 화면에서만 부릅니다.
 */
export function useCourseDraft(tripId: number) {
  const ownerId = useId();
  const storedDraft = useCourseDraftStore(state => state.drafts[tripId]);
  const updateDraft = useCourseDraftStore(state => state.updateDraft);
  // 이 여행의 초안이라도 다른 화면이 시작한 것이면 없는 것으로 봅니다.
  const draft = storedDraft?.ownerId === ownerId ? storedDraft : null;

  // store 는 화면이 사라져도 남으므로, 코스 화면을 벗어날 때(여행 화면을 나갈 때) 비웁니다.
  // 탭을 오가거나 위에 화면이 쌓일 때는 코스 화면이 살아 있어 비우지 않습니다.
  // 다른 화면이 시작한 초안은 건드리지 않습니다.
  useEffect(
    () => () =>
      updateDraft(tripId, current =>
        current?.ownerId === ownerId ? null : current,
      ),
    [tripId, ownerId, updateDraft],
  );

  /** 이 화면이 시작한 초안만 바꿉니다. */
  function updateOwnDraft(update: (current: CourseDraft) => CourseDraft) {
    updateDraft(tripId, current =>
      current?.ownerId === ownerId ? update(current) : current,
    );
  }

  /**
   * 정렬된 코스(useCourses 결과)를 복사해 수정 모드를 시작합니다.
   * 같은 여행을 다른 화면이 수정 중이면, 그 초안을 덮어쓰지 않도록 시작하지 않고 false 를 돌려줍니다.
   * (다른 화면의 초안은 그 화면이 사라질 때 비워지므로 계속 막히지는 않습니다.)
   */
  function startEditing(course: Course) {
    const current = useCourseDraftStore.getState().drafts[tripId];
    if (current !== undefined && current.ownerId !== ownerId) return false;

    const places = course.places.map(toDraftPlace);
    lastSessionId += 1;
    const sessionId = lastSessionId;
    updateDraft(tripId, () => ({
      ownerId,
      sessionId,
      courseId: course.course_id,
      day: course.day,
      version: course.version,
      places,
      originalPlaces: places,
    }));
    return true;
  }

  /** 삭제 표시를 켜고 끕니다. (휴지통 ↔ 되돌리기) */
  function toggleDeleted(key: string) {
    updateOwnDraft(current => ({
      ...current,
      places: current.places.map(place =>
        place.key === key ? { ...place, isDeleted: !place.isDeleted } : place,
      ),
    }));
  }

  /**
   * 드래그로 옮긴 결과를 반영합니다.
   * from, to 는 toEditRows(draft.places) 목록의 위치입니다. (드래그 목록이 알려 주는 값)
   */
  function movePlace(from: number, to: number) {
    updateOwnDraft(current => ({
      ...current,
      places: fromEditRows(reorderItems(toEditRows(current.places), from, to)),
    }));
  }

  /** 초안을 버리고 보기 모드로 돌아갑니다. */
  function stopEditing() {
    updateDraft(tripId, current =>
      current?.ownerId === ownerId ? null : current,
    );
  }

  return { draft, startEditing, toggleDeleted, movePlace, stopEditing };
}

/**
 * 저장하지 않은 변경이 있으면 경고 창을 띄우고 true 를 돌려줍니다.
 * 저장 중이면 나가지 못하게 막고(true) 기다려 달라고 안내합니다.
 * (나가면 저장 결과 안내를 볼 수 없어 충돌·실패를 모른 채 고친 내용이 사라질 수 있습니다.)
 * [나가기]를 누르면 초안을 버린 뒤 onLeave 를 실행합니다.
 * 수정 모드라도 바뀐 게 없으면 묻지 않고 초안을 버린 뒤 false 를 돌려줍니다.
 * (다른 탭에 다녀오면 보기 모드로 돌아오게)
 * 코스 화면의 뒤로 가기 경고와 여행 탭 바의 탭 이동 경고가 함께 씁니다.
 * 훅이 아니라서 누르는 순간에만 store 값을 꺼내 봅니다. 그 여행의 초안과 저장만 봅니다.
 */
export function confirmLeaveCourseDraft(tripId: number, onLeave: () => void) {
  const { drafts, clearDraft } = useCourseDraftStore.getState();
  const draft = drafts[tripId];
  if (draft === undefined) return false;
  const savingCount = queryClient.isMutating({
    mutationKey: getUpdateCourseMutationKey(tripId),
  });
  if (savingCount > 0) {
    Alert.alert('저장 중이에요', '잠시 후 다시 시도해 주세요.');
    return true;
  }
  if (!isDraftChanged(draft)) {
    clearDraft(tripId);
    return false;
  }

  Alert.alert('저장하지 않은 변경이 있어요', '나가면 변경한 내용이 사라져요.', [
    { text: '계속 수정', style: 'cancel' },
    {
      text: '나가기',
      style: 'destructive',
      onPress: () => {
        // 막을지 판단하는 값(초안)을 먼저 지운 뒤 이동합니다.
        clearDraft(tripId);
        onLeave();
      },
    },
  ]);
  return true;
}

/**
 * 그 여행에서 sessionId 회차의 수정이 아직 진행 중인지 확인합니다.
 * 기다리는 사이 초안을 버렸거나 새로 수정을 시작했으면 false 입니다.
 * 훅이 아니라서 부르는 순간의 store 값을 봅니다.
 */
export function isCurrentEditSession(tripId: number, sessionId: number) {
  return useCourseDraftStore.getState().drafts[tripId]?.sessionId === sessionId;
}

/**
 * 초안 장소들을 구간 제목과 섞어 한 줄 목록으로 펼칩니다.
 * 장소가 없는 구간에는 제목 아래에 빈 줄을 넣습니다.
 */
export function toEditRows(places: DraftPlace[]): EditRow[] {
  return COURSE_SECTIONS.flatMap((section): EditRow[] => {
    const sectionPlaces = places.filter(place => place.section === section);
    const header: EditRow = {
      type: 'HEADER',
      key: `header-${section}`,
      section,
    };
    if (sectionPlaces.length === 0) {
      return [header, { type: 'EMPTY', key: `empty-${section}`, section }];
    }
    return [
      header,
      ...sectionPlaces.map((place): EditRow => ({
        type: 'PLACE',
        key: place.key,
        place,
      })),
    ];
  });
}

/**
 * 펼친 목록을 다시 초안 장소들로 묶습니다.
 * 위에서부터 읽으며, 장소는 바로 위에 있는 제목의 구간이 됩니다.
 * 첫 제목보다 위에 놓인 장소는 아침이 됩니다.
 */
function fromEditRows(rows: EditRow[]): DraftPlace[] {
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
