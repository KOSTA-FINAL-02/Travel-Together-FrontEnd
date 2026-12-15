import type { Vote } from '@/types/vote';

/** 투표 API가 연결되기 전까지 화면 확인용으로 쓰는 임시 값입니다. */
export const MOCK_VOTES: Vote[] = [
  {
    id: 1,
    title: '2일차 오후에 여기 어때',
    description: '바다 보면서 쉬었다가 저녁 먹으러 가면 좋을 것 같아!',
    deadlineLabel: '오늘 22시 마감',
    isClosed: false,
    votedCount: 3,
    memberCount: 4,
    place: {
      name: '함덕해수욕장',
      district: '조천읍',
      categories: ['관광지', '해변'],
    },
    myChoice: 'DISAGREE',
    suggestion: null,
  },
  {
    id: 2,
    title: '2일차 오전에 여기 어때',
    description: null,
    deadlineLabel: '마감',
    isClosed: true,
    votedCount: 3,
    memberCount: 4,
    place: {
      name: '함덕해수욕장',
      district: '조천읍',
      categories: ['관광지', '해변'],
    },
    myChoice: 'DISAGREE',
    suggestion: '2일차 오후에 추가할까요?',
  },
  {
    id: 3,
    title: '여기 갈까말까',
    description: null,
    deadlineLabel: '마감',
    isClosed: true,
    votedCount: 3,
    memberCount: 4,
    place: {
      name: '함덕해수욕장',
      district: '조천읍',
      categories: ['관광지', '해변'],
    },
    myChoice: 'DISAGREE',
    suggestion: '1일차 오후에 가는 건 어때요?',
  },
];
