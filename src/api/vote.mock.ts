import type {
  CreateVoteRequest,
  CreateVoteResponse,
  GetVotesResponse,
  Vote,
} from '@/types/vote';

/** 목 응답이 오기까지 기다리는 시간. 로딩 화면을 확인할 수 있게 조금 늦춥니다. */
const MOCK_DELAY_MS = 500;

const HAMDEOK = {
  place_id: 1,
  place_name: '함덕해수욕장',
  thumbnail_url: null,
  region_name: '조천읍',
  category_name: '해변',
};

function createProsCons(
  voteId: number,
  selected: 'PROS' | 'CONS' | null,
  counts: [number, number],
) {
  return [
    {
      vote_option_id: voteId * 10 + 1,
      content: '찬성',
      place: null,
      choice_count: counts[0],
      is_selected: selected === 'PROS',
      is_winner: false,
    },
    {
      vote_option_id: voteId * 10 + 2,
      content: '반대',
      place: null,
      choice_count: counts[1],
      is_selected: selected === 'CONS',
      is_winner: false,
    },
  ];
}

/** 투표 API 대신 화면 확인용으로 쓰는 임시 값입니다. 서버와 같은 형식입니다. */
let mockVotes: Vote[] = [
  {
    vote_id: 1,
    vote_type: 'PROS_CONS',
    title: '2일차 오후에 여기 어때',
    description: '바다 보면서 쉬었다가 저녁 먹으러 가면 좋을 것 같아!',
    place: HAMDEOK,
    allow_multiple: false,
    end_at: '2026-12-31T22:00:00',
    is_ended: false,
    participant_count: 3,
    member_count: 4,
    is_voted: true,
    creator_nickname: '지민',
    created_at: '2026-12-20T10:00:00',
    options: createProsCons(1, 'CONS', [2, 1]),
  },
  {
    vote_id: 2,
    vote_type: 'PROS_CONS',
    title: '여기 갈까말까',
    description: null,
    place: HAMDEOK,
    allow_multiple: false,
    end_at: '2026-12-19T22:00:00',
    is_ended: true,
    participant_count: 3,
    member_count: 4,
    is_voted: false,
    creator_nickname: '서연',
    created_at: '2026-12-18T10:00:00',
    options: createProsCons(2, null, [1, 2]),
  },
];

export function getMockVotes(): Promise<GetVotesResponse> {
  return new Promise(resolve =>
    setTimeout(() => resolve(structuredClone(mockVotes)), MOCK_DELAY_MS),
  );
}

/** 목 투표 만들기. 찬반 투표를 7일 뒤 마감으로 목록 맨 앞에 더합니다. 장소는 함덕해수욕장으로 보여 줍니다. */
export function createMockVote(
  body: CreateVoteRequest,
): Promise<CreateVoteResponse> {
  const voteId = Math.max(0, ...mockVotes.map(vote => vote.vote_id)) + 1;
  const now = new Date();
  const endAt = new Date(now.getTime() + 7 * 86_400_000);
  const toServerTime = (date: Date) =>
    new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
      .toISOString()
      .slice(0, 19);
  mockVotes = [
    {
      vote_id: voteId,
      vote_type: body.vote_type,
      title: body.title,
      description: body.description ?? null,
      place: body.place_id === undefined ? null : HAMDEOK,
      allow_multiple: false,
      end_at: toServerTime(endAt),
      is_ended: false,
      participant_count: 0,
      member_count: 4,
      is_voted: false,
      creator_nickname: '나',
      created_at: toServerTime(now),
      options: createProsCons(voteId, null, [0, 0]),
    },
    ...mockVotes,
  ];
  return new Promise(resolve =>
    setTimeout(() => resolve(voteId), MOCK_DELAY_MS),
  );
}

/** 목 투표하기. 서버처럼 고른 항목으로 바꾸고 득표 수를 다시 셉니다. */
export function createMockVoteChoice(voteId: number, optionIds: number[]) {
  mockVotes = mockVotes.map(vote => {
    if (vote.vote_id !== voteId) return vote;
    const options = vote.options.map(option => {
      const isSelected = optionIds.includes(option.vote_option_id);
      const change = Number(isSelected) - Number(option.is_selected);
      return {
        ...option,
        is_selected: isSelected,
        choice_count: option.choice_count + change,
      };
    });
    return {
      ...vote,
      options,
      is_voted: true,
      participant_count: vote.participant_count + (vote.is_voted ? 0 : 1),
    };
  });
  return new Promise<null>(resolve =>
    setTimeout(() => resolve(null), MOCK_DELAY_MS),
  );
}
