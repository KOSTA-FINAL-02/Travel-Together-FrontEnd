import type { GetCoursesResponse } from '@/types/course';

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

/** 실제 서버처럼 잠깐 기다린 뒤 응답합니다. (로딩 화면 확인용) */
export function getMockCourses(): Promise<GetCoursesResponse> {
  return new Promise(resolve => {
    setTimeout(() => resolve(MOCK_COURSES), 500);
  });
}
