import { create } from 'zustand';

import type { CourseDraft } from '@/hooks/use-course-draft';

/**
 * 일정 수정 모드의 초안(저장 전 작업본)을 여행별로 담는 칸입니다.
 * 코스 화면과 여행 탭 바가 함께 봅니다. 고치는 방법은 hooks/use-course-draft.ts 에 있습니다.
 *
 * 서버 데이터의 사본이 아니라 사용자가 입력 중인 값입니다.
 * 수정 중에만 두고, 저장·나가기·코스 화면을 벗어날 때 비웁니다.
 * 화면 표시(보기 모드)는 항상 TanStack Query 의 코스 데이터로 합니다.
 *
 * 여행별로 나눈 이유: 실행 중 링크로 다른 여행 화면이 위에 열려도
 * 서로의 초안을 덮어쓰거나 지우지 않게 합니다.
 */
type CourseDraftState = {
  /** { [tripId]: 초안 }. 초안이 없는 여행은 보기 모드입니다. */
  drafts: Partial<Record<number, CourseDraft>>;
  /** 그 여행의 초안을 바꿉니다. null 을 돌려주면 비웁니다. */
  updateDraft: (
    tripId: number,
    update: (current: CourseDraft | null) => CourseDraft | null,
  ) => void;
  clearDraft: (tripId: number) => void;
};

export const useCourseDraftStore = create<CourseDraftState>(set => ({
  drafts: {},
  updateDraft: (tripId, update) =>
    set(state => ({
      drafts: {
        ...state.drafts,
        [tripId]: update(state.drafts[tripId] ?? null) ?? undefined,
      },
    })),
  clearDraft: tripId =>
    set(state => ({ drafts: { ...state.drafts, [tripId]: undefined } })),
}));
