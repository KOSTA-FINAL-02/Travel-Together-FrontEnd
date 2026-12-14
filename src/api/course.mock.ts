import { ApiError } from '@/api/client';
import type {
  Course,
  GetCoursesResponse,
  UpdateCourseRequest,
  UpdateCourseResponse,
} from '@/types/course';

/**
 * 백엔드 코스 API가 생기기 전까지 쓰는 임시 응답입니다.
 * .env.local 에 EXPO_PUBLIC_USE_MOCK_API=true 를 넣으면 api/course.ts 가 이 값을 돌려줍니다.
 *
 * 일부러 섞어 둔 것: 장소 순서가 정렬되어 있지 않음(1일차), 장소가 없는 일차(3일차)
 */
const MOCK_COURSES: GetCoursesResponse = [
  {
    course_id: 1,
    day: 1,
    date: '2026-12-20',
    version: 2,
    places: [
      {
        course_place_id: 103,
        section: 'DINNER',
        position: 1,
        description: null,
        place: {
          place_id: 13,
          place_name: '화암동굴',
          category_name: 'TOUR',
          detail: '동굴',
          x: 128.7662,
          y: 37.3248,
          thumbnail_url: null,
        },
      },
      {
        course_place_id: 101,
        section: 'MORNING',
        position: 1,
        description: null,
        place: {
          place_id: 11,
          place_name: '병방치 스카이워크',
          category_name: 'TOUR',
          detail: '전망대',
          x: 128.6237,
          y: 37.3925,
          thumbnail_url: null,
        },
      },
      {
        course_place_id: 102,
        section: 'LUNCH',
        position: 1,
        description: '콧등치기 국수',
        place: {
          place_id: 12,
          place_name: '정선 아리랑시장',
          category_name: 'FOOD',
          detail: '시장',
          x: 128.6608,
          y: 37.3807,
          thumbnail_url: null,
        },
      },
      {
        course_place_id: 104,
        section: 'MORNING',
        position: 2,
        description: null,
        place: {
          place_id: 14,
          place_name: '정선 레일바이크',
          category_name: 'LEISURE',
          detail: null,
          x: 128.7417,
          y: 37.4317,
          thumbnail_url: null,
        },
      },
    ],
  },
  {
    course_id: 2,
    day: 2,
    date: '2026-12-21',
    version: 0,
    places: [
      {
        course_place_id: 201,
        section: 'MORNING',
        position: 1,
        description: null,
        place: {
          place_id: 21,
          place_name: '가리왕산 케이블카',
          category_name: 'LEISURE',
          detail: '케이블카',
          x: 128.5903,
          y: 37.4652,
          thumbnail_url: null,
        },
      },
      {
        course_place_id: 202,
        section: 'LUNCH',
        position: 1,
        description: null,
        place: {
          place_id: 22,
          place_name: '정선 곤드레밥집',
          category_name: 'FOOD',
          detail: '한식',
          x: 128.6611,
          y: 37.3794,
          thumbnail_url: null,
        },
      },
    ],
  },
  { course_id: 3, day: 3, date: '2026-12-22', version: 0, places: [] },
];

/** 실제 서버처럼 기다리는 시간(ms). 로딩·저장 중 화면 확인용 */
const MOCK_DELAY_MS = 500;

/**
 * 버전 충돌 시험용: 이 course_id(2일차)를 저장하면 항상
 * "다른 멤버가 먼저 저장한" 것처럼 40900 으로 거절합니다.
 */
const CONFLICT_COURSE_ID = 2;

/** 가짜 서버의 현재 데이터. 저장하면 새 배열로 바꿉니다(직접 고치지 않음). */
let mockCourses: GetCoursesResponse = MOCK_COURSES;

/** 새로 추가된 장소에 줄 course_place_id */
let nextCoursePlaceId = 1000;

/** 저장 요청의 place_id 로 장소 정보를 찾는 가짜 장소 테이블 */
const MOCK_PLACE_TABLE = MOCK_COURSES.flatMap(course =>
  course.places.map(coursePlace => coursePlace.place),
);

/** 실제 서버처럼 잠깐 기다린 뒤 응답합니다. (로딩 화면 확인용) */
export function getMockCourses(): Promise<GetCoursesResponse> {
  // 매번 복사본을 줍니다. 같은 객체를 주면 저장 뒤에도 화면이 바뀌지 않을 수 있습니다.
  return respondLater(() => mockCourses.map(copyCourse));
}

/** 가짜 저장(PUT). 실제 서버처럼 version 을 비교하고, 통과하면 version 을 1 올립니다. */
export function updateMockCourse(
  courseId: number,
  body: UpdateCourseRequest,
): Promise<UpdateCourseResponse> {
  return respondLater(() => {
    const course = mockCourses.find(item => item.course_id === courseId);
    if (course === undefined) {
      throw new ApiError(40400, '코스를 찾을 수 없습니다.');
    }

    if (courseId === CONFLICT_COURSE_ID) {
      // 다른 멤버가 먼저 저장한 상황을 흉내 냅니다.
      replaceCourse({ ...course, version: course.version + 1 });
      throw new ApiError(40900, '다른 멤버가 먼저 수정했습니다.');
    }
    if (body.version !== course.version) {
      throw new ApiError(40900, '다른 멤버가 먼저 수정했습니다.');
    }

    const places = body.places.map(item => {
      const place = MOCK_PLACE_TABLE.find(
        candidate => candidate.place_id === item.place_id,
      );
      if (place === undefined) {
        throw new ApiError(40400, '장소를 찾을 수 없습니다.');
      }
      const coursePlaceId = item.course_place_id ?? nextCoursePlaceId++;
      return {
        course_place_id: coursePlaceId,
        section: item.section,
        position: item.position,
        description: item.description,
        place,
      };
    });

    const updated = { ...course, version: course.version + 1, places };
    replaceCourse(updated);
    return copyCourse(updated);
  });
}

function replaceCourse(updated: Course) {
  mockCourses = mockCourses.map(course =>
    course.course_id === updated.course_id ? updated : course,
  );
}

function copyCourse(course: Course): Course {
  return {
    ...course,
    places: course.places.map(coursePlace => ({
      ...coursePlace,
      place: { ...coursePlace.place },
    })),
  };
}

/** MOCK_DELAY_MS 뒤에 getValue 의 결과로 응답합니다. 던진 에러는 실패 응답이 됩니다. */
function respondLater<T>(getValue: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(getValue());
      } catch (error) {
        reject(error);
      }
    }, MOCK_DELAY_MS);
  });
}
