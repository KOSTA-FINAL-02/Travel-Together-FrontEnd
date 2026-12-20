import type { CategoryCode } from '@/types/place';

/**
 * 장소 대분류(서버 Category.code)의 화면 이름.
 * 장소 상세의 태그와 코스 화면의 장소 카드가 함께 씁니다.
 */
export const CATEGORY_LABELS: Record<CategoryCode, string> = {
  LODGING: '숙박',
  FESTIVAL: '축제',
  TOUR: '관광지',
  FOOD: '음식점',
  LEISURE: '레저',
  SHOP: '쇼핑',
  CAFE: '카페',
};

/**
 * 서버가 문자열로 준 대분류 코드의 화면 이름. 모르는 코드면 null 입니다.
 * (코스 응답의 category_name 은 타입이 string 이라 코드인지 먼저 확인합니다)
 */
export function getCategoryLabel(code: string): string | null {
  return isCategoryCode(code) ? CATEGORY_LABELS[code] : null;
}

/** 직접 가진 키만 봅니다. ('constructor' 같은 상속 속성을 코드로 보지 않게) */
function isCategoryCode(code: string): code is CategoryCode {
  return Object.hasOwn(CATEGORY_LABELS, code);
}
