export type GetRegionResponse = {
  region_id: number;
  region_name: string;
  region_group_name: string;
};

/** 장소 대분류. 서버 Category.code 와 같은 값 */
export type CategoryCode =
  'LODGING' | 'FESTIVAL' | 'TOUR' | 'FOOD' | 'LEISURE' | 'SHOP' | 'CAFE';

export type Review = {
  review_id: number;
  member_name: string;
  content: string;
  /** 고른 리뷰 칩의 글자 */
  chips: string[];
  /** 'YYYY-MM-DD' */
  created_at: string;
};

export type Place = {
  place_id: number;
  place_name: string;
  category_code: CategoryCode;
  /** 소분류. 없는 장소도 있습니다. */
  detail: string | null;
  address: string;
  /** 경도 */
  x: number;
  /** 위도 */
  y: number;
  image_url: string | null;
  /** 요일별 운영 시간 한 줄씩. 정보가 없으면 빈 배열 */
  opening_hours: string[];
  is_bookmarked: boolean;
  reviews: Review[];
};

/** 장소 검색 결과 한 줄. 북마크 여부·리뷰 같은 여행별 값은 없습니다. */
export type PlaceSummary = {
  place_id: number;
  category_id: number;
  /** 지역을 모르는 장소도 있습니다. */
  region_id: number | null;
  place_name: string;
  region_name: string | null;
  /** 경도 */
  x: number;
  /** 위도 */
  y: number;
  address: string;
  /** 소분류. 없는 장소도 있습니다. */
  detail: string | null;
  image_url: string | null;
  thumbnail_url: string | null;
  source: string;
  source_id: string;
};

export type GetPlacesResponse = PlaceSummary[];

export type GetPlacesParams = {
  /** 빈 문자열이면 이름 조건 없이 찾습니다. */
  keyword: string;
  /** null 이면 모든 카테고리 */
  categoryId: number | null;
};
