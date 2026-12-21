/** 하루 안의 구간. 서버 Course_Place.section 과 같은 값 */
export type CourseSection = 'MORNING' | 'LUNCH' | 'DINNER';

/** 코스에 들어간 장소 하나 (Course_Place + Place 일부) */
export type CoursePlace = {
  course_place_id: number;
  section: CourseSection;
  /** 같은 구간 안에서의 순서 (1부터). 화면의 하루 전체 번호는 따로 계산합니다. */
  position: number;
  description: string | null;
  place: {
    place_id: number;
    place_name: string;
    /** 대분류 (LODGING / FESTIVAL / TOUR / FOOD / LEISURE / SHOP / CAFE).
     *  place 도메인에 카테고리 타입이 생기면 그 타입으로 바꿉니다. */
    category_name: string;
    /** 소분류 (Place.detail). 없는 장소도 있습니다. */
    detail: string | null;
    /** 경도 */
    x: number;
    /** 위도 */
    y: number;
    thumbnail_url: string | null;
  };
};

/** 하루치 코스. 장소가 없는 일차도 places: [] 로 옵니다. */
export type Course = {
  course_id: number;
  /** 1일차부터 */
  day: number;
  /** 'YYYY-MM-DD'. 여행 날짜가 정해지기 전에는 null */
  date: string | null;
  /**
   * 일차별 버전 번호. 그 일차를 바꾸는 동작(추가·삭제·옮기기)마다 서버가 1씩 올립니다.
   * 줄어들지 않으므로, 같은 일차를 두 번 받으면 더 큰 쪽이 최신입니다.
   */
  version: number;
  places: CoursePlace[];
};

/** GET /api/v1/trips/{tripId}/courses */
export type GetCoursesResponse = Course[];

/**
 * POST /api/v1/trips/{tripId}/courses/{courseId}/places
 * 일차에 장소들을 한 번에 추가합니다. 서버가 배열 순서대로 그 일차 DINNER 끝에 넣고,
 * 하나라도 실패하면 전부 취소합니다. 한 곳만 담을 때도 한 개짜리 배열로 보냅니다.
 * 같은 일차에 이미 있는 장소도 한 줄 더 추가됩니다(같은 날 중복 허용).
 */
export type AddCoursePlacesRequest = {
  place_ids: number[];
};

/** 장소가 추가된 그 일차 (새 course_place_id 들, 올라간 version 포함) */
export type AddCoursePlacesResponse = Course;

/**
 * DELETE /api/v1/trips/{tripId}/courses/{courseId}/places/{coursePlaceId}
 * 장소가 빠진 그 일차. 서버가 구간마다 position 을 다시 매깁니다.
 */
export type DeleteCoursePlaceResponse = Course;

/**
 * PATCH /api/v1/trips/{tripId}/courses/{courseId}/places/{coursePlaceId}
 * 같은 일차 안에서 장소를 옮깁니다(구간 바꾸기 포함).
 * position 은 옮긴 뒤 그 구간 안의 순번(1부터)입니다. 범위를 넘으면 서버가 맨 앞·맨 끝으로 맞춥니다.
 */
export type MoveCoursePlaceRequest = {
  section: CourseSection;
  position: number;
};

/** 장소를 옮긴 그 일차. 서버가 구간마다 position 을 다시 매깁니다. */
export type MoveCoursePlaceResponse = Course;

/**
 * POST /api/v1/trips/{tripId}/courses/places
 * 여러 일차에 구간을 정해 한 번에 추가합니다. 하나라도 실패하면 전부 취소합니다.
 */
export type CreateCoursePlanRequest = {
  /** true면 요청한 일차를 이 일정으로 바꿉니다. 지출이 연결된 장소는 남습니다. */
  replace: boolean;
  days: {
    course_id: number;
    /** 카드에서 보여 준 날짜. 서버의 지금 날짜와 다르면 등록하지 않습니다. */
    date: string | null;
    places: { place_id: number; section: CourseSection }[];
  }[];
};

/** 장소가 추가된 일차들 */
export type CreateCoursePlanResponse = Course[];
