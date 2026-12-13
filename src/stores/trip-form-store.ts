import { create } from 'zustand';

import type { TripForm } from '@/types/trip';

type TripFormState = {
  /** 답한 항목만 들어 있습니다. */
  answers: Partial<TripForm>;
  setAnswer: <Key extends keyof TripForm>(
    key: Key,
    value: TripForm[Key],
  ) => void;
  reset: () => void;
};

export const useTripFormStore = create<TripFormState>(set => ({
  answers: {},
  setAnswer: (key, value) =>
    set(state => ({ answers: { ...state.answers, [key]: value } })),
  reset: () => set({ answers: {} }),
}));
