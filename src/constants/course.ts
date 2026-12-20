/** 장소 추가 한 번에 보낼 수 있는 최대 장소 수 (서버 CreateCoursePlacesRequestDto 의 @Size(max = 10)) */
export const MAX_PLACES_PER_ADD = 10;

/** 한 일차에 담을 수 있는 최대 장소 수 (서버 CoursePlaceServiceImpl 의 MAX_PLACES_PER_COURSE) */
export const MAX_PLACES_PER_DAY = 20;
