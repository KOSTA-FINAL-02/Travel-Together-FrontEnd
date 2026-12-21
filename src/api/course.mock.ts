import { ApiError } from '@/api/client';
import { ErrorCode } from '@/api/error-code';
import { MOCK_PLACES } from '@/api/place.mock';
import { MAX_PLACES_PER_ADD, MAX_PLACES_PER_DAY } from '@/constants/course';
import type {
  AddCoursePlacesRequest,
  AddCoursePlacesResponse,
  Course,
  CoursePlace,
  CourseSection,
  DeleteCoursePlaceResponse,
  GetCoursesResponse,
  MoveCoursePlaceRequest,
  MoveCoursePlaceResponse,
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

/** 실제 서버처럼 기다리는 시간(ms). 로딩·요청 중 화면 확인용 */
const MOCK_DELAY_MS = 500;

/** 구간 순서. 다시 번호를 매길 때 씁니다. */
const SECTIONS: CourseSection[] = ['MORNING', 'LUNCH', 'DINNER'];

/** 가짜 서버의 현재 데이터. 바꿀 때는 새 배열로 바꿉니다(직접 고치지 않음). */
let mockCourses: GetCoursesResponse = MOCK_COURSES;

/** 새로 추가된 장소에 줄 course_place_id */
let nextCoursePlaceId = 1000;

/** place_id 로 장소 정보를 찾는 가짜 장소 테이블 */
const MOCK_PLACE_TABLE = MOCK_COURSES.flatMap(course =>
  course.places.map(coursePlace => coursePlace.place),
);

/** 실제 서버처럼 잠깐 기다린 뒤 응답합니다. (로딩 화면 확인용) */
export function getMockCourses(): Promise<GetCoursesResponse> {
  // 매번 복사본을 줍니다. 같은 객체를 주면 바뀐 뒤에도 화면이 바뀌지 않을 수 있습니다.
  return respondLater(() => mockCourses.map(copyCourse));
}

/**
 * 가짜 장소 여러 개 추가. 실제 서버처럼 배열 순서대로 그 일차 DINNER 끝에 넣고 version 을 1 올립니다.
 * 같은 일차에 이미 있는 장소도 새 줄로 추가합니다(같은 날 중복 허용).
 * 하나라도 잘못되면 아무것도 넣지 않고 거절합니다(서버의 한 트랜잭션 흉내).
 */
export function addMockCoursePlaces(
  courseId: number,
  body: AddCoursePlacesRequest,
): Promise<AddCoursePlacesResponse> {
  return respondLater(() => {
    const course = findMockCourse(courseId);
    if (body.place_ids.length === 0) {
      throw new ApiError(ErrorCode.INVALID_INPUT, '추가할 장소가 없습니다.');
    }
    // 서버와 같은 상한: 한 번에 10곳, 하루 20곳
    if (body.place_ids.length > MAX_PLACES_PER_ADD) {
      throw new ApiError(
        ErrorCode.INVALID_INPUT,
        '한 번에 추가할 수 있는 장소 수를 넘었습니다.',
      );
    }
    if (course.places.length + body.place_ids.length > MAX_PLACES_PER_DAY) {
      throw new ApiError(
        ErrorCode.COURSE_PLACE_LIMIT_EXCEEDED,
        '하루 일정에 담을 수 있는 장소 수를 넘었습니다.',
      );
    }
    // 모두 찾은 뒤에 넣습니다. 중간에 못 찾으면 하나도 넣지 않습니다.
    const places = body.place_ids.map(placeId => {
      const place = findMockPlace(placeId);
      if (place === undefined) {
        throw new ApiError(
          ErrorCode.PLACE_NOT_FOUND,
          '장소를 찾을 수 없습니다.',
        );
      }
      return place;
    });

    const lastDinnerPosition = Math.max(
      0,
      ...course.places
        .filter(item => item.section === 'DINNER')
        .map(item => item.position),
    );
    const added: CoursePlace[] = places.map((place, index) => ({
      course_place_id: nextCoursePlaceId++,
      section: 'DINNER',
      position: lastDinnerPosition + index + 1,
      description: null,
      place,
    }));
    return saveMockCourse(course, [...sortByOrder(course.places), ...added]);
  });
}

/**
 * 지출이 연결된 것으로 보는 가짜 코스 장소(1일차 '정선 아리랑시장').
 * 목에는 지출과 코스의 연결이 없어, 서버의 40905 거절을 시험할 수 있게 하나를 정해 둡니다.
 */
const MOCK_COURSE_PLACE_IDS_WITH_EXPENSE = [102];

/**
 * 가짜 장소 삭제. 실제 서버처럼 구간마다 position 을 다시 매기고 version 을 1 올립니다.
 * 그 일차에 없는 장소(이미 삭제됨)면 COURSE_PLACE_NOT_FOUND, 지출이 연결된 장소면 COURSE_PLACE_HAS_EXPENSE 로 거절합니다.
 */
export function deleteMockCoursePlace(
  courseId: number,
  coursePlaceId: number,
): Promise<DeleteCoursePlaceResponse> {
  return respondLater(() => {
    const course = findMockCourse(courseId);
    findMockCoursePlace(course, coursePlaceId);
    if (MOCK_COURSE_PLACE_IDS_WITH_EXPENSE.includes(coursePlaceId)) {
      throw new ApiError(
        ErrorCode.COURSE_PLACE_HAS_EXPENSE,
        '지출이 연결된 장소는 삭제할 수 없습니다.',
      );
    }
    return saveMockCourse(
      course,
      sortByOrder(
        course.places.filter(item => item.course_place_id !== coursePlaceId),
      ),
    );
  });
}

/**
 * 가짜 장소 옮기기(같은 일차 안). 실제 서버처럼 position 이 범위를 넘으면 맨 앞·맨 끝으로 맞추고,
 * 구간마다 position 을 다시 매긴 뒤 version 을 1 올립니다.
 * 그 일차에 없는 장소(이미 삭제됨)면 COURSE_PLACE_NOT_FOUND 로 거절합니다.
 */
export function moveMockCoursePlace(
  courseId: number,
  coursePlaceId: number,
  body: MoveCoursePlaceRequest,
): Promise<MoveCoursePlaceResponse> {
  return respondLater(() => {
    const course = findMockCourse(courseId);
    const moving = findMockCoursePlace(course, coursePlaceId);
    if (!SECTIONS.includes(body.section)) {
      throw new ApiError(ErrorCode.INVALID_INPUT, '잘못된 입력값입니다.');
    }

    // 옮길 장소를 뺀 나머지를 구간·순서대로 놓고, 옮길 구간의 그 자리에 끼웁니다.
    const others = sortByOrder(
      course.places.filter(item => item.course_place_id !== coursePlaceId),
    );
    const target = others.filter(item => item.section === body.section);
    const index = Math.min(Math.max(body.position, 1), target.length + 1) - 1;
    target.splice(index, 0, { ...moving, section: body.section });
    const places = SECTIONS.flatMap(section =>
      section === body.section
        ? target
        : others.filter(item => item.section === section),
    );
    return saveMockCourse(course, places);
  });
}

function findMockCourse(courseId: number): Course {
  const course = mockCourses.find(item => item.course_id === courseId);
  if (course === undefined) {
    throw new ApiError(ErrorCode.COURSE_NOT_FOUND, '코스를 찾을 수 없습니다.');
  }
  return course;
}

function findMockCoursePlace(course: Course, coursePlaceId: number) {
  const coursePlace = course.places.find(
    item => item.course_place_id === coursePlaceId,
  );
  if (coursePlace === undefined) {
    throw new ApiError(
      ErrorCode.COURSE_PLACE_NOT_FOUND,
      '코스 장소를 찾을 수 없습니다.',
    );
  }
  return coursePlace;
}

/**
 * 장소 목록을 저장하고 version 을 1 올립니다. 서버처럼 구간마다 position 을 1부터 빈칸 없이 다시 매깁니다.
 * places 는 구간 안에서 원하는 순서대로 주어야 합니다.
 */
function saveMockCourse(course: Course, places: CoursePlace[]): Course {
  const positions: Record<CourseSection, number> = {
    MORNING: 0,
    LUNCH: 0,
    DINNER: 0,
  };
  const renumbered = sortBySection(places).map(item => {
    positions[item.section] += 1;
    return { ...item, position: positions[item.section] };
  });
  const updated = {
    ...course,
    version: course.version + 1,
    places: renumbered,
  };
  mockCourses = mockCourses.map(item =>
    item.course_id === updated.course_id ? updated : item,
  );
  return copyCourse(updated);
}

/** 구간 순서로만 모읍니다. 같은 구간 안에서는 주어진 순서를 지킵니다. */
function sortBySection(places: CoursePlace[]): CoursePlace[] {
  return SECTIONS.flatMap(section =>
    places.filter(item => item.section === section),
  );
}

/** 구간 순서, 같은 구간 안에서는 position 순으로 놓습니다. */
function sortByOrder(places: CoursePlace[]): CoursePlace[] {
  return SECTIONS.flatMap(section =>
    places
      .filter(item => item.section === section)
      .sort((a, b) => a.position - b.position),
  );
}

/**
 * place_id 로 장소 정보를 찾습니다. 코스 목에 없으면 장소 목(북마크·검색에 나오는 장소)에서 찾습니다.
 * 실제 서버가 place 테이블을 함께 읽는 것을 흉내 냅니다.
 */
function findMockPlace(placeId: number): CoursePlace['place'] | undefined {
  const coursePlace = MOCK_PLACE_TABLE.find(
    candidate => candidate.place_id === placeId,
  );
  if (coursePlace !== undefined) return coursePlace;

  const place = MOCK_PLACES.find(candidate => candidate.place_id === placeId);
  if (place === undefined) return undefined;
  return {
    place_id: place.place_id,
    place_name: place.place_name,
    category_name: place.category_code,
    detail: place.detail,
    x: place.x,
    y: place.y,
    thumbnail_url: place.image_url,
  };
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
