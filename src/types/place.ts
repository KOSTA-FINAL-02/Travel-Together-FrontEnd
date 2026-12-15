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
  /** 코스에 담긴 일차들(오름차순). 담기지 않았으면 빈 배열 */
  days: number[];
  reviews: Review[];
};
