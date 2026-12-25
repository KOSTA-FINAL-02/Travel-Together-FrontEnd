import type { ChatMessage, GetMessagesResponse } from '@/types/chat';

/**
 * 채팅 화면 확인용 임시 응답입니다.
 * .env.local 에 EXPO_PUBLIC_USE_MOCK_API=true 를 넣으면 api/chat.ts 가 이 값을 돌려줍니다.
 * 내 메시지로 보이려면 로그인한 회원 id 가 1 이어야 합니다.
 */
const MOCK_DELAY_MS = 500;

/** 위로 더 불러오기를 확인할 수 있게 한 번에 받는 수보다 많이 둡니다. */
const OLD_MESSAGE_COUNT = 40;

const OLD_MESSAGES: ChatMessage[] = Array.from(
  { length: OLD_MESSAGE_COUNT },
  (_, index) => ({
    message_id: index + 1,
    member_id: index % 3 === 0 ? 1 : 2,
    nickname: index % 3 === 0 ? '나' : '지민',
    message_type: 'TEXT',
    content: `이전 메시지 ${index + 1}`,
    created_at: `2026-12-19T${String(10 + Math.floor(index / 10)).padStart(2, '0')}:${String(index).padStart(2, '0')}:00`,
  }),
);

const RECENT_MESSAGES: ChatMessage[] = [
  {
    message_id: 41,
    member_id: null,
    nickname: null,
    message_type: 'SYSTEM',
    content: '서연님이 여행에 참여했어요.',
    created_at: '2026-12-20T12:29:00',
  },
  {
    message_id: 42,
    member_id: 2,
    nickname: '지민',
    message_type: 'TEXT',
    content: '안녕하세요',
    created_at: '2026-12-20T12:30:00',
  },
  {
    message_id: 43,
    member_id: 1,
    nickname: '나',
    message_type: 'TEXT',
    content: '안녕',
    created_at: '2026-12-20T12:31:00',
  },
  {
    message_id: 44,
    member_id: 3,
    nickname: '서연',
    message_type: 'TEXT',
    content: '다들 둘째 날 오후에 시간 괜찮아?',
    created_at: '2026-12-20T12:32:10',
  },
  {
    message_id: 45,
    member_id: 3,
    nickname: '서연',
    message_type: 'TEXT',
    content: '바다 보러 가고 싶은데 함덕이랑 성산 중에 고민 중이야',
    created_at: '2026-12-20T12:32:40',
  },
  {
    message_id: 46,
    member_id: 1,
    nickname: '나',
    message_type: 'TEXT',
    content: '좋아!',
    created_at: '2026-12-20T12:33:05',
  },
  {
    message_id: 47,
    member_id: 1,
    nickname: '나',
    message_type: 'TEXT',
    content: '투표로 정하자',
    created_at: '2026-12-20T12:33:20',
  },
  {
    message_id: 48,
    member_id: 1,
    nickname: '나',
    message_type: 'VOTE',
    content: '성산일출봉 갈까?',
    created_at: '2026-12-20T12:33:50',
  },
  {
    message_id: 49,
    member_id: 2,
    nickname: '지민',
    message_type: 'VOTE',
    // 투표 제목은 최대 50자입니다.
    content:
      '둘째 날 오후에 함덕해수욕장에서 놀다가 저녁은 근처 흑돼지 거리에서 먹는 일정으로 갈까요?',
    created_at: '2026-12-20T12:34:00',
  },
];

const MOCK_MESSAGES = [...OLD_MESSAGES, ...RECENT_MESSAGES];

/** 서버처럼 beforeId 보다 오래된 메시지 중 최근 size 개를 오래된 것부터 돌려줍니다. */
export function getMockMessages(
  beforeId: number | null,
  size: number,
): Promise<GetMessagesResponse> {
  const older =
    beforeId === null
      ? MOCK_MESSAGES
      : MOCK_MESSAGES.filter(message => message.message_id < beforeId);
  const page = older.slice(-size).map(message => ({ ...message }));
  return new Promise(resolve => setTimeout(() => resolve(page), MOCK_DELAY_MS));
}
