import { create } from 'zustand';

/**
 * 일정 추가 화면(일차를 고르고 들어옴)에서 고른 장소들입니다.
 * 일정 추가 화면의 체크박스와, 그 화면에서 연 장소 상세의 [선택하기]가 함께 봅니다.
 *
 * 서버 데이터의 사본이 아니라 아직 보내지 않은 사용자 입력입니다.
 * 일정 추가 화면이 열릴 때와 닫힐 때 비워서 옛 선택이 남지 않게 합니다.
 */
type CourseAddState = {
  /** 고른 장소의 place_id. 고른 순서대로 그 일차에 담깁니다. */
  selectedPlaceIds: number[];
  /** 고르지 않았으면 넣고, 골랐으면 뺍니다. */
  toggleSelected: (placeId: number) => void;
  clearSelected: () => void;
};

export const useCourseAddStore = create<CourseAddState>(set => ({
  selectedPlaceIds: [],
  toggleSelected: placeId =>
    set(state => ({
      selectedPlaceIds: state.selectedPlaceIds.includes(placeId)
        ? state.selectedPlaceIds.filter(id => id !== placeId)
        : [...state.selectedPlaceIds, placeId],
    })),
  clearSelected: () => set({ selectedPlaceIds: [] }),
}));
