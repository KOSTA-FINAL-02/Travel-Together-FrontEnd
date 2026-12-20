import type { CategoryCode } from '@/types/place';

/**
 * 장소 카테고리. id 는 서버 category 테이블의 기본 데이터(schema.sql) 순서와 같습니다.
 * 카테고리 목록 API 가 생기면 그 응답으로 바꿉니다.
 */
export const PLACE_CATEGORIES: {
  code: CategoryCode;
  id: number;
  label: string;
}[] = [
  { code: 'TOUR', id: 1, label: '관광지' },
  { code: 'FESTIVAL', id: 2, label: '축제' },
  { code: 'LEISURE', id: 3, label: '레저' },
  { code: 'LODGING', id: 4, label: '숙소' },
  { code: 'SHOP', id: 5, label: '쇼핑' },
  { code: 'FOOD', id: 6, label: '음식점' },
  { code: 'CAFE', id: 7, label: '카페' },
];
