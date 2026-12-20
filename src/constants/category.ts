import { PLACE_CATEGORIES } from '@/constants/place-category';

/**
 * 서버가 문자열로 준 대분류 코드(TOUR 등)의 화면 이름. 모르는 코드면 null 입니다.
 * 이름의 원본은 장소 카테고리 표(constants/place-category.ts) 하나입니다.
 * (코스 응답의 category_name 은 타입이 string 이라 표에서 찾아 확인합니다)
 * 장소 상세의 태그와 코스 화면의 장소 카드가 함께 씁니다.
 */
export function getCategoryLabel(code: string): string | null {
  return (
    PLACE_CATEGORIES.find(category => category.code === code)?.label ?? null
  );
}
