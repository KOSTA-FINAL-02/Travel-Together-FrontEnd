import { create } from 'zustand';

import type { CourseDraft } from '@/hooks/use-course-draft';

/**
 * 일정 수정 모드의 초안(저장 전 작업본)을 담는 칸입니다.
 * 코스 화면과 여행 탭 바가 함께 봅니다. 고치는 방법은 hooks/use-course-draft.ts 에 있습니다.
 *
 * 서버 데이터의 사본이 아니라 사용자가 입력 중인 값입니다.
 * 수정 중에만 두고, 저장·나가기·코스 화면을 벗어날 때 비웁니다.
 * 화면 표시(보기 모드)는 항상 TanStack Query 의 코스 데이터로 합니다.
 */
type CourseDraftState = {
  /** null 이면 보기 모드입니다. */
  draft: CourseDraft | null;
  updateDraft: (
    update: (current: CourseDraft | null) => CourseDraft | null,
  ) => void;
  clearDraft: () => void;
};

export const useCourseDraftStore = create<CourseDraftState>(set => ({
  draft: null,
  updateDraft: update => set(state => ({ draft: update(state.draft) })),
  clearDraft: () => set({ draft: null }),
}));
