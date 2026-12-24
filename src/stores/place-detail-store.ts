import { create } from 'zustand';

/** 장소 상세를 여는 데 필요한 값. 장소 상세 화면의 주소 파라미터와 같습니다. */
export type PlaceDetailRequest = {
  placeId: string;
  /** 있으면 여행 안에서 들어온 것입니다. 없으면(마이페이지·지도 탭 등) 정보와 리뷰만 보여 줍니다. */
  tripId?: string;
  /**
   * 어느 화면에서 열었는지. 일정에 담는 버튼이 달라집니다.
   * - 'bookmark'(코스 화면 북마크): [일정 추가] → 일차 고르기 → 바로 담기
   * - 'add'(일정 추가 화면, 일차로 들어옴): [선택하기] → 그 화면(selectionId 칸)의 체크와 같은 목록.
   *   칸이 없으면(일정 추가 화면이 닫혔거나 주소로 바로 열림) 고를 곳이 없으므로 버튼을 숨깁니다.
   * - 없음(코스 일차 탭 등): 담는 버튼 없음
   */
  from?: 'bookmark' | 'add';
  selectionId?: string;
  /** 'add' 일 때 일정 추가 화면의 일차. [선택하기]도 그 화면과 같은 상한(그 일차 기준)을 따릅니다. */
  day?: string;
};

/** 상세 시트를 놓을 자리. 여는 화면이 알려 줍니다. */
export type PlaceDetailLayout = {
  /** 열 때 목록 시트가 올라와 있던 높이. 상세가 이 높이에서 이어지고, 닫으면 이 높이로 돌아갑니다. */
  startHeight: number;
  /** 화면 헤더의 높이(상태 표시줄 포함). 끝까지 올려도 이 아래에서 멈춥니다. 헤더가 없으면 0 */
  headerHeight: number;
};

type PlaceDetailState = {
  /** 바텀시트로 열려 있는 장소. 닫혀 있으면 null */
  request: PlaceDetailRequest | null;
  layout: PlaceDetailLayout;
  openPlaceDetail: (
    request: PlaceDetailRequest,
    layout: PlaceDetailLayout,
  ) => void;
  closePlaceDetail: () => void;
};

export const usePlaceDetailStore = create<PlaceDetailState>(set => ({
  request: null,
  layout: { startHeight: 0, headerHeight: 0 },
  openPlaceDetail: (request, layout) => set({ request, layout }),
  closePlaceDetail: () => set({ request: null }),
}));
