export type VoteChoice = 'AGREE' | 'DISAGREE';

export type Vote = {
  id: number;
  title: string;
  description: string | null;
  /** 배지에 보여 줄 글자. 예: 오늘 22시 마감 */
  deadlineLabel: string;
  isClosed: boolean;
  votedCount: number;
  memberCount: number;
  place: {
    name: string;
    district: string;
    categories: string[];
  };
  /** 내가 고른 값. 아직 안 골랐으면 null */
  myChoice: VoteChoice | null;
  /** 마감된 투표에 붙는 AI 비서의 제안. 없으면 null */
  suggestion: string | null;
};
