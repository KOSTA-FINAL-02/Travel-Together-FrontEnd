import type { Place } from '@/types/place';

/** 여행 일차 API가 연결되기 전까지 쓰는 임시 값 */
export const MOCK_TRIP_DAYS = [1, 2, 3, 4];

/** 장소 API가 연결되기 전까지 화면 확인용으로 쓰는 임시 값입니다. */
export const MOCK_PLACES: Place[] = [
  {
    place_id: 11,
    place_name: '병방치 스카이워크',
    category_code: 'TOUR',
    detail: '전망대',
    address: '강원 정선군 정선읍 병방치길 225',
    x: 128.6237,
    y: 37.3925,
    image_url: null,
    place_detail: {
      overview: null,
      open_time: '월 09:00~18:00\n화 09:00~18:00',
      rest_date: null,
      extras: [],
    },
  },
  {
    place_id: 12,
    place_name: '정선 아리랑시장',
    category_code: 'FOOD',
    detail: '시장',
    address: '강원 정선군 정선읍 5일장길 40',
    x: 128.6608,
    y: 37.3807,
    image_url: null,
    place_detail: {
      overview: null,
      open_time: '09:00~19:00',
      rest_date: null,
      extras: [],
    },
  },
  {
    place_id: 13,
    place_name: '화암동굴',
    category_code: 'TOUR',
    detail: '동굴',
    address: '강원 정선군 화암면 화암동굴길 12',
    x: 128.7662,
    y: 37.3248,
    image_url: null,
    place_detail: {
      overview: null,
      open_time: '09:30~16:30',
      rest_date: null,
      extras: [],
    },
  },
  {
    place_id: 14,
    place_name: '정선 레일바이크',
    category_code: 'LEISURE',
    detail: null,
    address: '강원 정선군 여량면 노추산로 745',
    x: 128.7417,
    y: 37.4317,
    image_url: null,
    place_detail: null,
  },
  {
    place_id: 21,
    place_name: '가리왕산 케이블카',
    category_code: 'LEISURE',
    detail: '케이블카',
    address: '강원 정선군 북평면 중봉길 41-35',
    x: 128.5903,
    y: 37.4652,
    image_url: null,
    place_detail: {
      overview: null,
      open_time: '10:00~17:00',
      rest_date: null,
      extras: [],
    },
  },
  {
    place_id: 22,
    place_name: '정선 곤드레밥집',
    category_code: 'FOOD',
    detail: '한식',
    address: '강원 정선군 정선읍 봉양3길 22',
    x: 128.6611,
    y: 37.3794,
    image_url: null,
    place_detail: {
      overview: null,
      open_time: '월 11:00~20:00\n화 11:00~20:00',
      rest_date: null,
      extras: [],
    },
  },
];
