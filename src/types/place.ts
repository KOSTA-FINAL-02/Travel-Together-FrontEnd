/** 세부 지역. 여행과 장소의 region_id 는 이 번호입니다. */
export type Region = {
  region_id: number;
  region_name: string;
};

/**
 * 큰 지역과 그 안의 세부 지역들.
 * region_group_id 는 region_id 와 번호가 겹치므로 서버에 region_id 로 보내지 않습니다.
 */
export type RegionGroup = {
  region_group_id: number;
  region_group_name: string;
  regions: Region[];
};

export type GetRegionsResponse = RegionGroup[];

/** 장소 대분류. 서버 Category.code 와 같은 값 */
export type CategoryCode =
  'LODGING' | 'FESTIVAL' | 'TOUR' | 'FOOD' | 'LEISURE' | 'SHOP' | 'CAFE';

/** 리뷰 칩. 장소 카테고리마다 고를 수 있는 칩이 다릅니다. */
export type ReviewChip = {
  review_chip_id: number;
  code: string;
  label: string;
};

/** 장소 상세의 리뷰 한 건 */
export type Review = {
  review_id: number;
  /** 작성자 */
  member_id: number;
  nickname: string;
  content: string;
  /** ISO 날짜시간 */
  created_at: string;
  updated_at: string;
  review_chips: ReviewChip[];
};

export type GetReviewsResponse = Review[];

export type GetReviewChipsResponse = ReviewChip[];

export type CreateReviewRequest = {
  content: string;
  review_chip_ids: number[];
};

/** 내용과 칩을 통째로 바꿉니다. */
export type UpdateReviewRequest = CreateReviewRequest;

/** 카테고리마다 다른 추가 정보 한 줄 (대표 메뉴, 행사 기간 등). 그대로 그리면 됩니다. */
export type PlaceDetailExtra = {
  label: string;
  value: string;
};

/**
 * 장소 상세의 실시간 정보(TourAPI). 값이 없는 항목은 null 입니다.
 * VWORLD 장소이거나 서버가 TourAPI 에서 받지 못하면 place_detail 자체가 null 입니다.
 */
export type PlaceDetail = {
  /** 소개글. 줄바꿈이 들어 있을 수 있습니다. */
  overview: string | null;
  /** 영업·운영 시간 */
  open_time: string | null;
  /** 휴무일 */
  rest_date: string | null;
  /** 값이 있는 것만 옵니다. 없으면 빈 배열 */
  extras: PlaceDetailExtra[];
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
  place_detail: PlaceDetail | null;
};

/** 장소 데이터를 받아 온 곳. TOUR: 한국관광공사 TourAPI, VWORLD: 국토교통부 브이월드 */
export type PlaceSource = 'TOUR' | 'VWORLD';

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
  source: PlaceSource;
  source_id: string;
};

export type GetPlacesResponse = PlaceSummary[];

/** 여행 안에서 본 장소 한 줄. 이 여행에서 북마크했는지가 더해집니다. */
export type TripPlaceSummary = PlaceSummary & {
  is_bookmarked: boolean;
};

export type GetTripPlacesResponse = TripPlaceSummary[];

/** 장소 상세 조회 응답. 기본 정보는 항상 오고, 실시간 정보는 place_detail 에 옵니다. */
export type GetPlaceResponse = PlaceSummary & {
  place_detail: PlaceDetail | null;
};

export type GetPlacesParams = {
  /** 빈 문자열이면 이름 조건 없이 찾습니다. */
  keyword: string;
  /** null 이면 모든 카테고리 */
  categoryId: number | null;
};

export type GetTripPlacesParams = {
  /** 빈 문자열이면 이름 조건 없이 찾습니다. */
  keyword: string;
  /** null 이면 모든 카테고리 */
  categoryId: number | null;
  /** 이 세부 지역의 장소만 찾습니다. null 이면 모든 지역 */
  regionId: number | null;
};

/** 이 여행에서 북마크한 장소 한 줄 */
export type GetBookmarkResponse = PlaceSummary & {
  bookmark_id: number;
};

export type GetBookmarksResponse = GetBookmarkResponse[];

export type CreateBookmarkRequest = {
  place_id: number;
};

/** 내 리뷰 한 건. 마이페이지의 후기 탭에서 씁니다. */
export type MyReview = {
  review_id: number;
  place_id: number;
  place_name: string;
  category_id: number;
  /** 장소의 대분류 이름 */
  category_name: string;
  content: string;
  /** ISO 날짜시간 */
  created_at: string;
  updated_at: string;
  review_chips: ReviewChip[];
};

export type GetMyReviewsResponse = MyReview[];
