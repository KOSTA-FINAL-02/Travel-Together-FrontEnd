import { create } from 'zustand';

/**
 * 일정 추가 화면(일차를 고르고 들어옴)에서 고른 장소들입니다.
 * 일정 추가 화면의 체크박스와, 그 화면에서 연 장소 상세의 [선택하기]가 함께 봅니다.
 *
 * 서버 데이터의 사본이 아니라 아직 보내지 않은 사용자 입력입니다.
 * 일정 추가 화면마다 자기 칸(selectionId)을 가집니다. 화면이 열릴 때 칸을 만들고 닫힐 때 그 칸만 지웁니다.
 * 그래서 일정 추가 화면이 둘 겹쳐 있어도(예: 초대 링크로 다른 여행이 위에 열림) 서로의 선택을 지우지 않습니다.
 * 장소 상세는 주소로 받은 selectionId 칸이 있을 때만 [선택하기]를 보입니다.
 * (칸이 없으면 그 선택을 담을 일정 추가 화면이 없는 것입니다)
 */
type CourseAddState = {
  /** 칸별 고른 장소의 place_id. 고른 순서대로 그 일차에 담깁니다. */
  selections: Record<string, number[]>;
  /** 일정 추가 화면이 열릴 때: 빈 칸을 만듭니다. */
  openSelection: (selectionId: string) => void;
  /** 일정 추가 화면이 닫힐 때: 그 칸만 지웁니다. */
  closeSelection: (selectionId: string) => void;
  /**
   * 고르지 않았으면 넣고, 골랐으면 뺍니다. 칸이 없으면(화면이 닫힘) 아무것도 하지 않습니다.
   * 새로 고를 때 이미 maxCount 곳을 골랐으면 넣지 않고 false 를 돌려줍니다(화면이 안내).
   * 상한 검사를 여기 한곳에 두어, 일정 추가 화면의 체크와 장소 상세의 [선택하기]가 같은 규칙을 따릅니다.
   */
  toggleSelected: (
    selectionId: string,
    placeId: number,
    maxCount: number,
  ) => boolean;
  /** 고른 장소들 중 placeIds 를 뺍니다. 칸이 없으면(화면이 닫힘) 아무것도 하지 않습니다. */
  removeSelected: (selectionId: string, placeIds: number[]) => void;
};

export const useCourseAddStore = create<CourseAddState>((set, get) => ({
  selections: {},
  openSelection: selectionId =>
    set(state => ({ selections: { ...state.selections, [selectionId]: [] } })),
  closeSelection: selectionId =>
    set(state => {
      const { [selectionId]: _closed, ...rest } = state.selections;
      return { selections: rest };
    }),
  toggleSelected: (selectionId, placeId, maxCount) => {
    const selected = getSelection(get().selections, selectionId);
    if (selected === undefined) return true;
    const isSelected = selected.includes(placeId);
    if (!isSelected && selected.length >= maxCount) return false;
    set(state => ({
      selections: {
        ...state.selections,
        [selectionId]: isSelected
          ? selected.filter(id => id !== placeId)
          : [...selected, placeId],
      },
    }));
    return true;
  },
  removeSelected: (selectionId, placeIds) => {
    const selected = getSelection(get().selections, selectionId);
    if (selected === undefined) return;
    set(state => ({
      selections: {
        ...state.selections,
        [selectionId]: selected.filter(id => !placeIds.includes(id)),
      },
    }));
  },
}));

/**
 * 칸 하나를 읽습니다. 칸은 반드시 이 함수로 읽습니다.
 * selectionId 는 주소(장소 상세)에서 오므로 'constructor'·'__proto__' 같은 값일 수 있습니다.
 * 일반 객체는 이런 상속 속성을 가지고 있어 그대로 읽으면 배열이 아닌 값이 나오므로,
 * 화면이 직접 만든(자기 속성으로 등록된) 칸만 돌려주고 아니면 undefined 입니다.
 */
export function getSelection(
  selections: Record<string, number[]>,
  selectionId: string,
): number[] | undefined {
  return Object.hasOwn(selections, selectionId)
    ? selections[selectionId]
    : undefined;
}

/**
 * 일정 추가 화면 하나의 칸 이름을 새로 만듭니다.
 * 주소(장소 상세의 selectionId)에 실리므로 화면마다 겹치지 않는 임의 값으로 만듭니다.
 * (React 의 useId 는 앱을 다시 켜면 같은 값이 다시 나와, 옛 주소가 새 화면의 칸을 가리킬 수 있습니다)
 */
export function createSelectionId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
